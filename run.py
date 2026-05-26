from app import create_app, db
from app.models import User, Job, Application
from datetime import datetime, timedelta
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
    print(f"✅ 生成 {num} 个学长案例")

def init_test_data():
    """初始化测试数据"""
    with app.app_context():
        print("=" * 50)
        print("🚀 开始创建测试数据...")
        print("=" * 50)
        
        # 1. 创建用户账号
        users_created = []
        
        if not User.query.filter_by(username='admin').first():
            admin = User(username='admin', email='admin@neu.edu.cn', role='admin', 
                        real_name='系统管理员', is_verified=True)
            admin.set_password('admin123')
            db.session.add(admin)
            users_created.append("管理员: admin / admin123")
        
        if not User.query.filter_by(username='student1').first():
            s1 = User(username='student1', email='student1@neu.edu.cn', role='student',
                     real_name='张三', student_id='20210001', major='计算机科学与技术', 
                     grade='2021', is_verified=True)
            s1.set_password('123456')
            db.session.add(s1)
            users_created.append("学生1: student1 / 123456")
        
        if not User.query.filter_by(username='student2').first():
            s2 = User(username='student2', email='student2@neu.edu.cn', role='student',
                     real_name='李四', student_id='20220002', major='软件工程',
                     grade='2022', is_verified=True)
            s2.set_password('123456')
            db.session.add(s2)
            users_created.append("学生2: student2 / 123456")
        
        if not User.query.filter_by(username='student3').first():
            s3 = User(username='student3', email='student3@neu.edu.cn', role='student',
                     real_name='王五', student_id='20230003', major='人工智能',
                     grade='2023', is_verified=True)
            s3.set_password('123456')
            db.session.add(s3)
            users_created.append("学生3: student3 / 123456")
        
        if not User.query.filter_by(username='huawei').first():
            c1 = User(username='huawei', email='hr@huawei.com', role='company',
                     company_name='华为技术有限公司', 
                     company_description='全球领先的ICT基础设施和智能终端提供商', is_verified=True)
            c1.set_password('123456')
            db.session.add(c1)
            users_created.append("企业1: huawei / 123456")
        
        if not User.query.filter_by(username='tencent').first():
            c2 = User(username='tencent', email='hr@tencent.com', role='company',
                     company_name='腾讯科技有限公司',
                     company_description='以技术丰富互联网用户的生活', is_verified=True)
            c2.set_password('123456')
            db.session.add(c2)
            users_created.append("企业2: tencent / 123456")
        
        if not User.query.filter_by(username='alibaba').first():
            c3 = User(username='alibaba', email='hr@alibaba.com', role='company',
                     company_name='阿里巴巴集团',
                     company_description='让天下没有难做的生意', is_verified=True)
            c3.set_password('123456')
            db.session.add(c3)
            users_created.append("企业3: alibaba / 123456")
        
        db.session.commit()
        for u in users_created:
            print(f"✅ 创建 {u}")

        # 2. 批量生成岗位数据
        company_user = User.query.filter_by(username='huawei').first()
        company_user2 = User.query.filter_by(username='tencent').first()
        
        if Job.query.count() < 10:
            print("\n生成岗位数据...")
            jobs_created = 0
            for i in range(50):
                category = random.choice(list(JOB_TITLES.keys()))
                title = random.choice(JOB_TITLES[category])
                company = random.choice(COMPANIES)
                location = random.choice(LOCATIONS)
                job_type = random.choices(['fulltime', 'internship', 'parttime'], weights=[60, 35, 5])[0]
                salary = random.choice(SALARY_RANGES['internship'] if job_type == 'internship' else SALARY_RANGES['fulltime'])
                
                job = Job(
                    title=title,
                    company_name=company,
                    job_type=job_type,
                    location=location,
                    salary_range=salary,
                    description=generate_job_description(title, company),
                    requirements=generate_job_requirements(),
                    publisher_id=random.choice([company_user.id, company_user2.id]),
                    status='active',
                    created_at=datetime.now() - timedelta(days=random.randint(0, 30))
                )
                db.session.add(job)
                jobs_created += 1
            
            db.session.commit()
            print(f"✅ 生成 {jobs_created} 个岗位")
        
        # 3. 创建投递记录
        student1 = User.query.filter_by(username='student1').first()
        student2 = User.query.filter_by(username='student2').first()
        
        if Application.query.count() == 0:
            jobs = Job.query.limit(5).all()
            if jobs and student1:
                for i, job in enumerate(jobs[:3]):
                    status = ['pending', 'viewed', 'interview'][i % 3]
                    app_record = Application(
                        user_id=student1.id,
                        job_id=job.id,
                        resume_text=f'我是东北大学计算机专业学生，对{job.title}岗位非常感兴趣。',
                        status=status
                    )
                    db.session.add(app_record)
            
            if jobs and student2:
                for job in jobs[1:3]:
                    app_record = Application(
                        user_id=student2.id,
                        job_id=job.id,
                        resume_text=f'我是软件工程专业学生，希望应聘{job.title}。',
                        status='pending'
                    )
                    db.session.add(app_record)
            
            db.session.commit()
            print("✅ 创建投递记录")
        
        # 4. 生成学长去向数据
        generate_alumni_data(50)
        
        print("\n" + "=" * 50)
        print("✅ 测试数据创建完成！")
        print("=" * 50)
        print("\n测试账号：")
        print("管理员: admin / admin123")
        print("学生: student1 / 123456, student2 / 123456, student3 / 123456")
        print("企业: huawei / 123456, tencent / 123456, alibaba / 123456")
        print("=" * 50)

if __name__ == '__main__':
    if len(sys.argv) > 1:
        if sys.argv[1] == 'init':
            with app.app_context():
                db.create_all()
                print("✅ 数据库表创建成功！")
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
        app.run(debug=True, host='0.0.0.0', port=5000)
