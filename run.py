from app import create_app, db
from app.models import User, Job, Application, PointsAccount, UserBalance
from app.services.company_demo_seed import ensure_company_console_demo_data
from app.services.job_seed import HOT_JOB_SOURCE_NOTE, seed_hot_jobs
from datetime import datetime, timedelta
from pathlib import Path
import sys
import random

app = create_app('development')

@app.shell_context_processor
def make_shell_context():
    return dict(db=db, User=User, Job=Job, Application=Application)

# ============ 数据模板 ============
COMPANIES = [
    '字节跳动', '腾讯', '阿里巴巴', '百度', '华为', '京东', '美团', '小米',
    '网易', '滴滴', '拼多多', '快手', '哔哩哔哩', 'OPPO', 'vivo',
    '中国银行', '工商银行', '招商银行', '中信证券', '华泰证券',
    '宝马', '奔驰', '大众', '比亚迪', '蔚来', '理想', '小鹏',
    '中石化', '中石油', '国家电网', '中国移动', '中国联通',
    '联想', 'DELL', 'HP', '微软', 'IBM', 'Oracle'
]

JOB_TITLES = {
    'tech': ['Java开发工程师', 'Python后端开发', '前端开发工程师', 'Android开发', 'iOS开发',
             '算法工程师', '机器学习工程师', '数据分析师', '测试工程师', '运维工程师'],
    'product': ['产品经理', '产品运营', 'UI设计师', '交互设计师', '用户研究员'],
    'business': ['市场营销', '销售代表', '客户经理', '商务拓展', '运营专员'],
    'finance': ['财务分析师', '会计', '审计专员', '投资分析师', '风控专员']
}

LOCATIONS = ['北京', '上海', '深圳', '广州', '杭州', '成都', '武汉', '南京', '西安', '沈阳', '大连', '重庆']

MAJORS = ['计算机科学与技术', '软件工程', '人工智能', '数据科学', '电子信息工程',
          '通信工程', '自动化', '金融学', '会计学', '工商管理', '市场营销']

POSITIONS_ALUMNI = ['软件工程师', '算法工程师', '产品经理', '数据分析师', '前端工程师',
                    '后端工程师', '测试工程师', '架构师', '项目经理', '技术总监']

SALARY_RANGES = {
    'internship': ['100-150元/天', '150-200元/天', '200-300元/天'],
    'fulltime': ['8k-12k', '10k-15k', '15k-20k', '18k-25k', '20k-30k', '25k-40k']
}

ADVICE_TEMPLATES = [
    "技术方向选择很重要，要选择有发展前景的领域",
    "简历一定要突出项目经验，最好有量化的成果",
    "面试前要充分了解公司和岗位，做好准备",
    "多参加实习，积累实际工作经验",
    "算法和数据结构一定要扎实掌握",
    "春招秋招要提前准备，机会稍纵即逝"
]


def generate_job_description(title, company):
    """生成岗位描述"""
    responsibilities = [
        "参与产品需求分析和技术方案设计",
        "负责核心模块的开发和优化",
        "与团队协作完成项目交付",
        "进行代码审查和技术分享",
        "解决生产环境技术问题"
    ]
    desc = f"负责{company}的{title}相关工作。\n\n岗位职责：\n"
    for i, r in enumerate(random.sample(responsibilities, 3), 1):
        desc += f"{i}. {r}\n"
    return desc

def generate_job_requirements():
    """生成岗位要求"""
    reqs = [
        "本科及以上学历，计算机或相关专业",
        "具有良好的编程基础",
        "良好的团队协作能力",
        "熟悉常用数据结构和算法",
        "有实际项目经验者优先"
    ]
    result = "任职要求：\n"
    for i, r in enumerate(random.sample(reqs, 4), 1):
        result += f"{i}. {r}\n"
    return result

def generate_alumni_data(num=50):
    """生成学长去向数据文件"""
    alumni_list = []
    for i in range(num):
        name = f"学长{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]}{i // 26 + 1 if i >= 26 else ''}"
        graduation_year = random.choice(['2020', '2021', '2022', '2023', '2024'])
        degree = random.choices(['本科', '硕士', '博士'], weights=[50, 40, 10])[0]
        base_salary = {'本科': random.randint(15, 30), '硕士': random.randint(25, 50), '博士': random.randint(40, 80)}[degree]
        total_salary = base_salary + (2024 - int(graduation_year)) * 3 + random.randint(-5, 10)
        
        alumni_list.append({
            'name': name,
            'graduation_year': graduation_year,
            'degree': degree,
            'major': random.choice(MAJORS),
            'company': random.choice(COMPANIES),
            'position': random.choice(POSITIONS_ALUMNI),
            'location': random.choice(LOCATIONS),
            'salary': f"{total_salary}万/年",
            'salary_level': 'high' if total_salary >= 40 else ('medium' if total_salary >= 25 else 'low'),
            'advice': random.choice(ADVICE_TEMPLATES)
        })
    
    # 写入数据文件
    with open('app/data/alumni_data.py', 'w', encoding='utf-8') as f:
        f.write("# -*- coding: utf-8 -*-\n# 学长去向数据\n\nALUMNI_DATA = [\n")
        for alumni in alumni_list:
            f.write("    {\n")
            for key, value in alumni.items():
                f.write(f"        '{key}': '{value}',\n")
            f.write("    },\n")
        f.write("]\n")
    print(f"[OK] 生成 {num} 个学长案例")


def ensure_zero_value_accounts():
    """补齐缺失的积分/余额账户，初始值统一为 0。"""
    points_created = 0
    balance_created = 0
    for user in User.query.all():
        if not user.points_account:
            user.points_account = PointsAccount(balance=0, total_earned=0, total_spent=0, login_streak=0)
            points_created += 1
        if not user.balance_info:
            user.balance_info = UserBalance(balance=0, total_recharged=0, total_spent=0, vip_level=0)
            balance_created += 1
    if points_created or balance_created:
        db.session.commit()
    return {"points": points_created, "balances": balance_created}


def init_test_data():
    """初始化测试数据"""
    with app.app_context():
        print("=" * 50)
        print("开始创建测试数据...")
        print("=" * 50)

        existing_student_ids = {
            student_id
            for (student_id,) in db.session.query(User.student_id).filter(User.student_id.isnot(None)).all()
            if student_id
        }

        def reserve_student_id(preferred: str) -> str:
            if preferred not in existing_student_ids:
                existing_student_ids.add(preferred)
                return preferred

            try:
                candidate = int(preferred) + 1
            except (TypeError, ValueError):
                candidate = 20240001

            while str(candidate) in existing_student_ids:
                candidate += 1

            reserved = str(candidate)
            existing_student_ids.add(reserved)
            return reserved

        def upsert_user(username, email, role, password, **fields):
            user = User.query.filter_by(username=username).first()
            if not user:
                user = User(username=username, email=email, role=role)
                db.session.add(user)

            user.email = email
            user.role = role
            user.set_password(password)

            student_id = fields.pop('student_id', None)
            if student_id and not user.student_id:
                user.student_id = reserve_student_id(student_id)

            for key, value in fields.items():
                setattr(user, key, value)

            if user.student_id:
                existing_student_ids.add(user.student_id)
            if not user.points_account:
                user.points_account = PointsAccount(balance=0, total_earned=0, total_spent=0, login_streak=0)
            if not user.balance_info:
                user.balance_info = UserBalance(balance=0, total_recharged=0, total_spent=0, vip_level=0)
            return user
        
        # 1. 创建用户账号
        users_created = []

        ensured_users = [
            ("管理员", upsert_user('admin', 'admin@neu.edu.cn', 'admin', 'admin123', real_name='系统管理员', is_verified=True)),
            ("学生", upsert_user('student', 'student@neu.edu.cn', 'student', '123456', real_name='学生账号', student_id='20210001', major='计算机科学与技术', grade='2021', is_verified=True)),
            ("学生1", upsert_user('student1', 'student1@neu.edu.cn', 'student', '123456', real_name='张三', student_id='20241001', major='计算机科学与技术', grade='2021', is_verified=True)),
            ("学生2", upsert_user('student2', 'student2@neu.edu.cn', 'student', '123456', real_name='李四', student_id='20241002', major='软件工程', grade='2022', is_verified=True)),
            ("学生3", upsert_user('student3', 'student3@neu.edu.cn', 'student', '123456', real_name='王五', student_id='20241003', major='人工智能', grade='2023', is_verified=True)),
            ("企业", upsert_user('company', 'hr@company.com', 'company', '123456', company_name='测试科技有限公司', company_description='用于登录测试的企业账号', is_verified=True)),
            ("企业1", upsert_user('huawei', 'hr@huawei.com', 'company', '123456', company_name='华为技术有限公司', company_description='全球领先的ICT基础设施和智能终端提供商', is_verified=True)),
            ("企业2", upsert_user('tencent', 'hr@tencent.com', 'company', '123456', company_name='腾讯科技有限公司', company_description='以技术丰富互联网用户的生活', is_verified=True)),
            ("企业3", upsert_user('alibaba', 'hr@alibaba.com', 'company', '123456', company_name='阿里巴巴集团', company_description='让天下没有难做的生意', is_verified=True)),
        ]

        db.session.commit()
        for label, user in ensured_users:
            print(f"[OK] 保障 {label}: {user.username} / {'admin123' if user.username == 'admin' else '123456'}")
        account_stats = ensure_zero_value_accounts()
        print(f"[OK] 0 初始账户已补齐：积分账户 +{account_stats['points']}，余额账户 +{account_stats['balances']}")

        # 2. 批量生成岗位数据
        company_user = User.query.filter_by(username='huawei').first()
        company_user2 = User.query.filter_by(username='tencent').first()
        
        print("\n生成/补齐热门岗位数据...")
        jobs_created = seed_hot_jobs(minimum=60)
        print(f"[OK] 热门岗位数据已就绪，新增 {jobs_created} 个岗位")
        print(f"[INFO] {HOT_JOB_SOURCE_NOTE}")
        
        # 3. 创建投递记录
        student1 = User.query.filter_by(username='student1').first()
        student2 = User.query.filter_by(username='student2').first()
        student3 = User.query.filter_by(username='student3').first()
        
        if Application.query.count() == 0:
            jobs = Job.query.limit(5).all()
            if jobs and student1:
                for i, job in enumerate(jobs[:3]):
                    status = ['pending', 'viewed', 'interview'][i % 3]
                    app_record = Application(
                        user_id=student1.id,
                        job_id=job.id,
                        cover_letter=f'我是东北大学计算机专业学生，对{job.title}岗位非常感兴趣。',
                        status=status
                    )
                    db.session.add(app_record)
            
            if jobs and student2:
                for job in jobs[1:3]:
                    app_record = Application(
                        user_id=student2.id,
                        job_id=job.id,
                        cover_letter=f'我是软件工程专业学生，希望应聘{job.title}。',
                        status='pending'
                    )
                    db.session.add(app_record)
            
            db.session.commit()
            print("[OK] 创建投递记录")

        demo_stats = ensure_company_console_demo_data(company_user, [student1, student2, student3])
        print(f"[OK] 企业工作台演示数据已就绪：{demo_stats['jobs']} 个岗位，新增 {demo_stats['created_applications']} 条申请")
        
        # 4. 生成学长去向数据
        if Path('app/data/alumni_data.py').exists():
            print("[OK] 学长去向数据文件已存在")
        else:
            generate_alumni_data(50)
        
        print("\n" + "=" * 50)
        print("[OK] 测试数据创建完成！")
        print("=" * 50)
        print("\n测试账号：")
        print("管理员: admin / admin123")
        print("学生端: student1 / 123456")
        print("企业端: huawei / 123456")
        print("补充账号: student2 / 123456, student3 / 123456, tencent / 123456, alibaba / 123456")
        print("=" * 50)

if __name__ == '__main__':
    if len(sys.argv) > 1:
        if sys.argv[1] == 'init':
            with app.app_context():
                db.create_all()
                seed_hot_jobs(minimum=60)
                print("[OK] 数据库表创建成功！")
                print("[OK] 热门岗位种子数据已写入数据库！")
        elif sys.argv[1] == 'test':
            with app.app_context():
                db.create_all()
            init_test_data()
        else:
            print("使用方法：")
            print("  python run.py          # 启动服务器")
            print("  python run.py init     # 初始化数据库")
            print("  python run.py test     # 创建测试数据")
    else:
        app.run(debug=True, use_reloader=False, host='0.0.0.0', port=5000)
