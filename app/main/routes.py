# from flask import render_template, request
# from app.main import main_bp
# from app.models import Job
# from sqlalchemy import or_

# @main_bp.route('/')
# def index():
#     """首页"""
#     # 获取分页参数
#     page = request.args.get('page', 1, type=int)
#     per_page = 12
    
#     # 获取筛选参数
#     job_type = request.args.get('job_type', '')
#     keyword = request.args.get('keyword', '')
    
#     # 构建查询
#     query = Job.query.filter_by(status='active')
    
#     if job_type:
#         query = query.filter_by(job_type=job_type)
    
#     if keyword:
#         query = query.filter(
#             or_(
#                 Job.title.contains(keyword),
#                 Job.company_name.contains(keyword),
#                 Job.description.contains(keyword)
#             )
#         )
    
#     # 分页
#     pagination = query.order_by(Job.created_at.desc()).paginate(
#         page=page, per_page=per_page, error_out=False
#     )
    
#     jobs = pagination.items
    
#     return render_template('index.html', jobs=jobs, pagination=pagination)

# @main_bp.route('/alumni')
# def alumni():
#     """学长去向页面 - 真实数据"""
#     alumni_data = [
#         # 高薪档（50万+）
#         {
#             'name': '学长A',
#             'graduation_year': '2021',
#             'degree': '本科',
#             'major': '软件工程',
#             'company': '蚂蚁集团',
#             'position': '产品经理',
#             'salary': '65万/年',
#             'location': '杭州',
#             'industry': '互联网/游戏/软件',
#             'advice': '别来互联网 快跑',
#             'avatar_color': '#667eea',
#             'salary_level': 'high'
#         },
#         {
#             'name': '学长B',
#             'graduation_year': '2022',
#             'degree': '硕士',
#             'major': '控制工程',
#             'company': '互联网大厂',
#             'position': '开发工程师',
#             'salary': '75万/年',
#             'location': '北京',
#             'industry': '互联网/游戏/软件',
#             'advice': '多思考，多交流，做领导关心的事，不要蒙头写代码',
#             'avatar_color': '#f093fb',
#             'salary_level': 'high'
#         },
#         {
#             'name': '学长C',
#             'graduation_year': '2021',
#             'degree': '本科',
#             'major': '应用统计学',
#             'company': '腾讯',
#             'position': '大模型算法工程师',
#             'salary': '72万/年',
#             'location': '深圳',
#             'industry': '互联网/游戏/软件',
#             'advice': '选择比努力更重要',
#             'avatar_color': '#4facfe',
#             'salary_level': 'high'
#         },
#         {
#             'name': '学长D',
#             'graduation_year': '2021',
#             'degree': '硕士',
#             'major': '数学与应用数学',
#             'company': '某机器人公司',
#             'position': '算法工程师',
#             'salary': '70万/年',
#             'location': '苏州',
#             'industry': '电子/通信/硬件',
#             'advice': '找准红利赛道，不要去卷',
#             'avatar_color': '#43e97b',
#             'salary_level': 'high'
#         },
#         {
#             'name': '学长E',
#             'graduation_year': '2018',
#             'degree': '本科',
#             'major': '冶金工程',
#             'company': '某互联网大厂',
#             'position': '采购经理',
#             'salary': '62万/年',
#             'location': '上海',
#             'industry': '互联网/游戏/软件',
#             'advice': '加油',
#             'avatar_color': '#fa709a',
#             'salary_level': 'high'
#         },
#         {
#             'name': '学长F',
#             'graduation_year': '2017',
#             'degree': '硕士',
#             'major': '自动化',
#             'company': '机器人公司',
#             'position': '算法研发',
#             'salary': '50万/年',
#             'location': '杭州',
#             'industry': '互联网/游戏/软件',
#             'advice': '加油啊',
#             'avatar_color': '#667eea',
#             'salary_level': 'high'
#         },
#         {
#             'name': '学长G',
#             'graduation_year': '2023',
#             'degree': '博士',
#             'major': '冶金工程',
#             'company': '央企',
#             'position': '首席研究员',
#             'salary': '50万/年',
#             'location': '上海',
#             'industry': '化工/能源/环保',
#             'advice': '别怕冷门专业，国家需要尖端材料人才，深耕技术会有大舞台',
#             'avatar_color': '#f093fb',
#             'salary_level': 'high'
#         },
        
#         # 中高薪档（30-50万）
#         {
#             'name': '学长H',
#             'graduation_year': '2020',
#             'degree': '本科',
#             'major': '国际经济与贸易',
#             'company': '某互金公司',
#             'position': '风控策略',
#             'salary': '40万/年',
#             'location': '上海',
#             'industry': '金融/经济/投资/财会',
#             'advice': '加油，人生是一片旷野，多尝试选择喜欢的',
#             'avatar_color': '#4facfe',
#             'salary_level': 'medium-high'
#         },
#         {
#             'name': '学长I',
#             'graduation_year': '2021',
#             'degree': '硕士',
#             'major': '安全工程',
#             'company': '新能源大厂',
#             'position': '高级EHS工程师',
#             'salary': '36万/年',
#             'location': '北京',
#             'industry': '化工/能源/环保',
#             'advice': '城市、行业、岗位（专业），选对一个就大不一样',
#             'avatar_color': '#43e97b',
#             'salary_level': 'medium-high'
#         },
#         {
#             'name': '学长J',
#             'graduation_year': '2021',
#             'degree': '硕士',
#             'major': '统计学',
#             'company': '国企',
#             'position': '市场分析经理',
#             'salary': '35万/年',
#             'location': '沈阳',
#             'industry': '电子/通信/硬件',
#             'advice': '年终奖能不能扛事，决定了一个人能走多远',
#             'avatar_color': '#fa709a',
#             'salary_level': 'medium-high'
#         },
#         {
#             'name': '学长K',
#             'graduation_year': '2023',
#             'degree': '本科',
#             'major': '机械设计制造及其自动化',
#             'company': '华为',
#             'position': '机器人控制工程师',
#             'salary': '32万/年',
#             'location': '沈阳',
#             'industry': '电子/通信/硬件',
#             'advice': '刚毕业别计较加班费，多跟老师傅学现场调试经验',
#             'avatar_color': '#667eea',
#             'salary_level': 'medium-high'
#         },
#         {
#             'name': '学长L',
#             'graduation_year': '2022',
#             'degree': '本科',
#             'major': '自动化',
#             'company': '某央企发电集团总部',
#             'position': '高级副主管',
#             'salary': '31万/年',
#             'location': '北京',
#             'industry': '化工/能源/环保',
#             'advice': '抓住机会',
#             'avatar_color': '#f093fb',
#             'salary_level': 'medium-high'
#         },
#         {
#             'name': '学长M',
#             'graduation_year': '2025',
#             'degree': '硕士',
#             'major': '冶金工程',
#             'company': '新势力车企',
#             'position': '性能开发',
#             'salary': '30万/年',
#             'location': '北京',
#             'industry': '汽车/机械/制造',
#             'advice': '校招就是广撒网多捞鱼',
#             'avatar_color': '#4facfe',
#             'salary_level': 'medium-high'
#         },
        
#         # 中等薪资档（20-30万）
#         {
#             'name': '学长N',
#             'graduation_year': '2021',
#             'degree': '本科',
#             'major': '思想政治教育',
#             'company': '某安防龙头',
#             'position': '销售经理',
#             'salary': '25万/年',
#             'location': '北京',
#             'industry': '电子/通信/硬件',
#             'advice': '人怕入错行',
#             'avatar_color': '#43e97b',
#             'salary_level': 'medium'
#         },
#         {
#             'name': '学长O',
#             'graduation_year': '2022',
#             'degree': '硕士',
#             'major': '控制工程',
#             'company': '银行',
#             'position': '网络安全',
#             'salary': '25万/年',
#             'location': '天津',
#             'industry': '金融/经济/投资/财会',
#             'advice': '早挣钱',
#             'avatar_color': '#fa709a',
#             'salary_level': 'medium'
#         },
#         {
#             'name': '学长P',
#             'graduation_year': '2024',
#             'degree': '博士',
#             'major': '计算机科学与技术',
#             'company': '海信集团',
#             'position': '博士后创新人才',
#             'salary': '25万/年',
#             'location': '青岛',
#             'industry': '互联网/游戏/软件',
#             'advice': '这个城市节奏不快，下班能有时间健身、看书，工作生活能平衡好',
#             'avatar_color': '#667eea',
#             'salary_level': 'medium'
#         },
#         {
#             'name': '学长Q',
#             'graduation_year': '2021',
#             'degree': '本科',
#             'major': '机械工程',
#             'company': '央企主机厂',
#             'position': '技术员',
#             'salary': '22万/年',
#             'location': '沈阳',
#             'industry': '汽车/机械/制造',
#             'advice': '工作四年了，活在当下，选择大于努力',
#             'avatar_color': '#f093fb',
#             'salary_level': 'medium'
#         },
#         {
#             'name': '学长R',
#             'graduation_year': '2025',
#             'degree': '本科',
#             'major': '计算机科学与技术',
#             'company': '大厂',
#             'position': '数据开发工程师',
#             'salary': '22万/年',
#             'location': '上海',
#             'industry': '互联网/游戏/软件',
#             'advice': '我们的人生是旷野，不是轨道',
#             'avatar_color': '#4facfe',
#             'salary_level': 'medium'
#         },
#         {
#             'name': '学长S',
#             'graduation_year': '2025',
#             'degree': '本科',
#             'major': '电子信息工程',
#             'company': '制造业',
#             'position': '软件工程师',
#             'salary': '20万/年',
#             'location': '广州',
#             'industry': '电子/通信/硬件',
#             'advice': '同学们尽力去大厂，要不就考公',
#             'avatar_color': '#43e97b',
#             'salary_level': 'medium'
#         },
        
#         # 较低薪资档（20万以下）
#         {
#             'name': '学长T',
#             'graduation_year': '2025',
#             'degree': '本科',
#             'major': '机械工程',
#             'company': '某主机厂',
#             'position': '产品工程师',
#             'salary': '13万/年',
#             'location': '重庆',
#             'industry': '汽车/机械/制造',
#             'advice': '学机械好啊，有那么多车间可以选择，选择面很大',
#             'avatar_color': '#fa709a',
#             'salary_level': 'low'
#         },
#         {
#             'name': '学长U',
#             'graduation_year': '2018',
#             'degree': '本科',
#             'major': '冶金工程',
#             'company': '输变电制造企业',
#             'position': '研发管理',
#             'salary': '12万/年',
#             'location': '昌吉',
#             'industry': '汽车/机械/制造',
#             'advice': '尽量找双休不加班的吧',
#             'avatar_color': '#667eea',
#             'salary_level': 'low'
#         },
#         {
#             'name': '学长V',
#             'graduation_year': '2023',
#             'degree': '硕士',
#             'major': '化学',
#             'company': '市直行政机关',
#             'position': '办公室四级主任科员',
#             'salary': '12万/年',
#             'location': '新乡',
#             'industry': '公共事业/NGO/政府',
#             'advice': '有之以为利，无之以为用',
#             'avatar_color': '#f093fb',
#             'salary_level': 'low'
#         },
#         {
#             'name': '学长W',
#             'graduation_year': '2023',
#             'degree': '硕士',
#             'major': '马克思主义理论',
#             'company': '市直机关',
#             'position': '四主',
#             'salary': '11万/年',
#             'location': '哈尔滨',
#             'industry': '公共事业/NGO/政府',
#             'advice': '领导同事都挺好 氛围融洽',
#             'avatar_color': '#4facfe',
#             'salary_level': 'low'
#         }
#     ]
    
#     # 筛选参数
#     industry_filter = request.args.get('industry', '')
#     degree_filter = request.args.get('degree', '')
#     salary_filter = request.args.get('salary', '')
    
#     # 应用筛选
#     filtered_data = alumni_data
    
#     if industry_filter:
#         filtered_data = [a for a in filtered_data if a['industry'] == industry_filter]
    
#     if degree_filter:
#         filtered_data = [a for a in filtered_data if a['degree'] == degree_filter]
    
#     if salary_filter:
#         filtered_data = [a for a in filtered_data if a['salary_level'] == salary_filter]
    
#     # 统计数据
#     stats = {
#         'total': len(alumni_data),
#         'avg_salary': '35万',
#         'top_company': '互联网大厂',
#         'top_industry': '互联网/游戏/软件'
#     }
    
#     return render_template('main/alumni.html', 
#                          alumni_data=filtered_data, 
#                          stats=stats,
#                          all_alumni=alumni_data)

# @main_bp.route('/about')
# def about():
#     """关于页面"""
#     return render_template('main/about.html')
from flask import render_template, request, send_file, redirect, url_for, flash
from flask_login import login_required, current_user
from app.main import main_bp
from app.models import Job, Resume
from app import db
from datetime import datetime, timedelta

@main_bp.route('/')
def index():
    """首页"""
    # 管理员登录后自动跳转到系统总览
    if current_user.is_authenticated and current_user.role == 'admin':
        return redirect(url_for('dashboard.system_overview'))
    
    page = request.args.get('page', 1, type=int)
    
    # 获取最新岗位
    query = Job.query.filter_by(status='active')
    
    pagination = query.order_by(Job.created_at.desc()).paginate(
        page=page,
        per_page=6,
        error_out=False
    )
    
    jobs = pagination.items
    
    return render_template('index.html', jobs=jobs, pagination=pagination)

@main_bp.route('/alumni')
def alumni():
    """学长去向页面"""
    # 导入学长数据
    try:
        from app.data.alumni_data import ALUMNI_DATA
    except ImportError:
        # 如果数据文件不存在，使用默认数据
        ALUMNI_DATA = []
    
    # 获取筛选参数
    degree = request.args.get('degree', '')
    industry = request.args.get('industry', '')
    salary = request.args.get('salary', '')
    
    # 筛选数据
    filtered_data = ALUMNI_DATA.copy()
    
    if degree:
        filtered_data = [a for a in filtered_data if a['degree'] == degree]
    
    if industry:
        filtered_data = [a for a in filtered_data if a['industry'] == industry]
    
    if salary:
        if salary == 'high':
            filtered_data = [a for a in filtered_data if a['salary_level'] == 'high']
        elif salary == 'medium-high':
            filtered_data = [a for a in filtered_data if a['salary_level'] == 'medium-high']
        elif salary == 'medium':
            filtered_data = [a for a in filtered_data if a['salary_level'] == 'medium']
        elif salary == 'low':
            filtered_data = [a for a in filtered_data if a['salary_level'] == 'low']
    
    # 计算统计数据
    stats = {
        'total': len(ALUMNI_DATA),
        'avg_salary': '35万',
        'top_company': '字节跳动'
    }
    
    return render_template('main/alumni.html', 
                         alumni_data=filtered_data,
                         stats=stats)

@main_bp.route('/about')
def about():
    """关于我们页面"""
    return render_template('main/about.html')

@main_bp.route('/contact')
def contact():
    """联系我们页面"""
    return render_template('main/contact.html')

@main_bp.route('/help')
def help():
    """帮助中心页面"""
    return render_template('main/help.html')

@main_bp.route('/shop')
def shop():
    """解忧小铺页面"""
    return render_template('main/shop.html')

@main_bp.route('/vip')
def vip():
    """VIP通道页面"""
    return render_template('main/vip.html')

@main_bp.route('/resume-edit', methods=['GET', 'POST'])
@login_required
def resume_edit():
    """简历编辑页面，支持保存简历数据"""
    resume = Resume.query.filter_by(user_id=current_user.id).first()

    if request.method == 'POST':
        full_name = request.form.get('full_name', '').strip()
        phone = request.form.get('phone', '').strip()
        email = request.form.get('email', '').strip()
        intention = request.form.get('intention', '').strip()

        school = request.form.get('school', '').strip()
        major = request.form.get('major', '').strip()
        degree = request.form.get('degree', '').strip()
        edu_start = request.form.get('edu_start', '').strip()
        edu_end = request.form.get('edu_end', '').strip()

        company = request.form.get('company', '').strip()
        position = request.form.get('position', '').strip()
        work_start = request.form.get('work_start', '').strip()
        work_end = request.form.get('work_end', '').strip()
        work_desc = request.form.get('work_desc', '').strip()

        project_name = request.form.get('project_name', '').strip()
        project_role = request.form.get('project_role', '').strip()
        project_desc = request.form.get('project_desc', '').strip()

        skills = request.form.get('skills', '').strip()
        summary = request.form.get('summary', '').strip()

        education_parts = [p for p in [school, major, degree, f"{edu_start} ~ {edu_end}".strip(' ~')] if p]
        education_text = ' | '.join(education_parts)
        experience_parts = [p for p in [company, position, f"{work_start} ~ {work_end}".strip(' ~'), work_desc] if p]
        experience_text = ' | '.join(experience_parts)
        project_parts = [p for p in [project_name, project_role, project_desc] if p]
        project_text = ' | '.join(project_parts)

        required_fields = [full_name, phone, email, intention, education_text, skills]
        if not all(required_fields):
            flash('请完善姓名、电话、邮箱、求职意向、教育经历和技能后再保存。', 'warning')
        else:
            if not resume:
                resume = Resume(user_id=current_user.id)
                db.session.add(resume)

            resume.full_name = full_name
            resume.phone = phone
            resume.email = email
            resume.intention = intention
            resume.education = education_text
            resume.experience = experience_text
            resume.projects = project_text
            resume.skills = skills
            resume.summary = summary

            db.session.commit()
            flash('简历已保存，可用于岗位投递。', 'success')

            next_url = request.args.get('next')
            if next_url:
                return redirect(next_url)
            return redirect(url_for('main.resume_edit'))

    return render_template('main/resume_edit.html', resume=resume)

@main_bp.route('/recharge')
@login_required
def recharge():
    """充值中心页面"""
    from app.models import UserBalance, RechargeRecord
    
    # 获取用户余额
    balance_info = UserBalance.query.filter_by(user_id=current_user.id).first()
    if not balance_info:
        balance_info = UserBalance(user_id=current_user.id, balance=0.0)
        db.session.add(balance_info)
        db.session.commit()
    
    # 获取最近充值记录
    records = RechargeRecord.query.filter_by(user_id=current_user.id).order_by(
        RechargeRecord.created_at.desc()
    ).limit(5).all()
    
    return render_template('main/recharge.html', balance=balance_info, records=records)

@main_bp.route('/api/check-payment', methods=['POST'])
@login_required
def check_payment():
    """检查支付状态（模拟）"""
    from flask import jsonify
    import random
    # 模拟支付成功概率
    success = random.random() > 0.3  # 70%成功率
    if success:
        # 这里可以更新用户余额
        return jsonify({'status': 'success', 'message': '充值成功！'})
    return jsonify({'status': 'pending', 'message': '等待支付...'})


# ==================== 帖子相关路由 ====================

@main_bp.route('/api/posts', methods=['GET'])
def get_posts():
    """获取帖子列表"""
    from flask import jsonify
    from app.models import Post, User
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    category = request.args.get('category', '')
    
    query = Post.query.filter_by(status='active')
    
    if category and category != 'all':
        query = query.filter_by(category=category)
    
    # 置顶帖子优先
    query = query.order_by(Post.is_pinned.desc(), Post.created_at.desc())
    
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    posts = pagination.items
    
    posts_data = []
    for post in posts:
        author_name = '匿名用户' if post.is_anonymous else post.author.username
        posts_data.append({
            'id': post.id,
            'user_id': post.user_id,
            'title': post.title,
            'content': post.content[:200] + '...' if len(post.content) > 200 else post.content,
            'category': post.category,
            'author': author_name,
            'is_anonymous': post.is_anonymous,
            'view_count': post.view_count,
            'like_count': post.like_count,
            'reply_count': post.replies.count(),
            'is_pinned': post.is_pinned,
            'is_featured': post.is_featured,
            'created_at': post.created_at.strftime('%Y-%m-%d %H:%M')
        })
    
    return jsonify({
        'posts': posts_data,
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    })


@main_bp.route('/api/posts', methods=['POST'])
@login_required
def create_post():
    """创建新帖子"""
    from flask import jsonify
    from app.models import Post
    from app import db
    
    data = request.get_json()
    
    title = data.get('title', '').strip()
    content = data.get('content', '').strip()
    category = data.get('category', 'general')
    tags = data.get('tags', '')
    is_anonymous = data.get('is_anonymous', False)
    
    if not title or len(title) < 5:
        return jsonify({'success': False, 'message': '标题至少5个字符'}), 400
    
    if not content or len(content) < 10:
        return jsonify({'success': False, 'message': '内容至少10个字符'}), 400
    
    post = Post(
        user_id=current_user.id,
        title=title,
        content=content,
        category=category,
        tags=tags,
        is_anonymous=is_anonymous
    )
    
    db.session.add(post)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': '发布成功！',
        'post_id': post.id
    })


@main_bp.route('/api/posts/<int:post_id>', methods=['GET'])
def get_post_detail(post_id):
    """获取帖子详情"""
    from flask import jsonify
    from app.models import Post, Reply
    from app import db
    
    post = Post.query.get_or_404(post_id)
    
    # 增加浏览次数
    post.view_count += 1
    db.session.commit()
    
    author_name = '匿名用户' if post.is_anonymous else post.author.username
    
    # 获取评论
    replies = Reply.query.filter_by(post_id=post_id, status='active', parent_id=None).order_by(Reply.created_at.desc()).all()
    replies_data = []
    for reply in replies:
        reply_author = '匿名用户' if reply.is_anonymous else reply.author.username
        children_data = []
        for child in reply.children.filter_by(status='active').all():
            child_author = '匿名用户' if child.is_anonymous else child.author.username
            children_data.append({
                'id': child.id,
                'user_id': child.user_id,
                'content': child.content,
                'author': child_author,
                'is_anonymous': child.is_anonymous,
                'like_count': child.like_count,
                'created_at': child.created_at.strftime('%Y-%m-%d %H:%M')
            })
        replies_data.append({
            'id': reply.id,
            'user_id': reply.user_id,
            'content': reply.content,
            'author': reply_author,
            'is_anonymous': reply.is_anonymous,
            'like_count': reply.like_count,
            'created_at': reply.created_at.strftime('%Y-%m-%d %H:%M'),
            'children': children_data
        })
    
    return jsonify({
        'id': post.id,
        'user_id': post.user_id,
        'title': post.title,
        'content': post.content,
        'category': post.category,
        'tags': post.tags,
        'author': author_name,
        'is_anonymous': post.is_anonymous,
        'view_count': post.view_count,
        'like_count': post.like_count,
        'is_pinned': post.is_pinned,
        'is_featured': post.is_featured,
        'created_at': post.created_at.strftime('%Y-%m-%d %H:%M'),
        'replies': replies_data
    })


@main_bp.route('/api/posts/<int:post_id>/reply', methods=['POST'])
@login_required
def create_reply(post_id):
    """创建回复"""
    from flask import jsonify
    from app.models import Post, Reply
    from app import db
    
    post = Post.query.get_or_404(post_id)
    data = request.get_json()
    
    content = data.get('content', '').strip()
    parent_id = data.get('parent_id')
    is_anonymous = data.get('is_anonymous', False)
    
    if not content or len(content) < 2:
        return jsonify({'success': False, 'message': '回复内容至少2个字符'}), 400
    
    reply = Reply(
        post_id=post_id,
        user_id=current_user.id,
        content=content,
        parent_id=parent_id,
        is_anonymous=is_anonymous
    )
    
    db.session.add(reply)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': '回复成功！',
        'reply_id': reply.id
    })


@main_bp.route('/api/posts/<int:post_id>/like', methods=['POST'])
@login_required
def like_post(post_id):
    """点赞帖子"""
    from flask import jsonify
    from app.models import Post, PostLike
    from app import db
    
    post = Post.query.get_or_404(post_id)
    
    # 检查是否已点赞
    existing_like = PostLike.query.filter_by(user_id=current_user.id, post_id=post_id).first()
    
    if existing_like:
        # 取消点赞
        db.session.delete(existing_like)
        post.like_count = max(0, post.like_count - 1)
        db.session.commit()
        return jsonify({'success': True, 'liked': False, 'like_count': post.like_count})
    else:
        # 添加点赞
        like = PostLike(user_id=current_user.id, post_id=post_id)
        db.session.add(like)
        post.like_count += 1
        db.session.commit()
        return jsonify({'success': True, 'liked': True, 'like_count': post.like_count})


# ==================== 用户余额相关路由 ====================

@main_bp.route('/api/balance', methods=['GET'])
@login_required
def get_balance():
    """获取用户余额"""
    from flask import jsonify
    from app.models import UserBalance
    
    balance_info = UserBalance.query.filter_by(user_id=current_user.id).first()
    
    if not balance_info:
        # 创建默认余额记录
        from app import db
        balance_info = UserBalance(user_id=current_user.id, balance=0.0)
        db.session.add(balance_info)
        db.session.commit()
    
    return jsonify({
        'balance': balance_info.balance,
        'total_recharged': balance_info.total_recharged,
        'total_spent': balance_info.total_spent,
        'vip_level': balance_info.vip_level,
        'vip_expire_at': balance_info.vip_expire_at.strftime('%Y-%m-%d') if balance_info.vip_expire_at else None
    })


@main_bp.route('/api/recharge', methods=['POST'])
@login_required
def do_recharge():
    """执行充值"""
    from flask import jsonify
    from app.models import UserBalance, RechargeRecord
    from app import db
    import uuid
    from datetime import datetime
    
    data = request.get_json()
    amount = data.get('amount', 0)
    payment_method = data.get('payment_method', 'wechat')
    
    if amount <= 0:
        return jsonify({'success': False, 'message': '充值金额无效'}), 400
    
    # 计算赠送金额
    bonus = 0
    if amount >= 500:
        bonus = 50
    elif amount >= 200:
        bonus = 15
    elif amount >= 100:
        bonus = 5
    
    # 创建充值记录
    order_no = f"R{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:8].upper()}"
    
    record = RechargeRecord(
        user_id=current_user.id,
        amount=amount,
        bonus=bonus,
        payment_method=payment_method,
        status='success',
        order_no=order_no,
        completed_at=datetime.utcnow()
    )
    
    # 更新用户余额
    balance_info = UserBalance.query.filter_by(user_id=current_user.id).first()
    if not balance_info:
        balance_info = UserBalance(user_id=current_user.id)
        db.session.add(balance_info)
    
    total_credit = amount + bonus
    balance_info.balance += total_credit
    balance_info.total_recharged += amount
    
    db.session.add(record)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': f'充值成功！到账 ¥{total_credit}',
        'amount': amount,
        'bonus': bonus,
        'total_credit': total_credit,
        'new_balance': balance_info.balance,
        'order_no': order_no
    })


@main_bp.route('/api/recharge-records', methods=['GET'])
@login_required
def get_recharge_records():
    """获取充值记录"""
    from flask import jsonify
    from app.models import RechargeRecord
    
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    
    pagination = RechargeRecord.query.filter_by(user_id=current_user.id).order_by(
        RechargeRecord.created_at.desc()
    ).paginate(page=page, per_page=per_page, error_out=False)
    
    records = []
    for record in pagination.items:
        records.append({
            'id': record.id,
            'amount': record.amount,
            'bonus': record.bonus,
            'payment_method': '微信支付' if record.payment_method == 'wechat' else '支付宝',
            'status': record.status,
            'order_no': record.order_no,
            'created_at': record.created_at.strftime('%Y-%m-%d %H:%M')
        })
    
    return jsonify({
        'records': records,
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    })


# ==================== 删除帖子/回复相关路由 ====================

@main_bp.route('/api/posts/<int:post_id>', methods=['DELETE'])
@login_required
def delete_post(post_id):
    """删除帖子"""
    from flask import jsonify
    from app.models import Post
    from app import db
    
    post = Post.query.get_or_404(post_id)
    
    # 只有作者本人可以删除
    if post.user_id != current_user.id:
        return jsonify({'success': False, 'message': '无权删除此帖子'}), 403
    
    post.status = 'deleted'
    db.session.commit()
    
    return jsonify({'success': True, 'message': '删除成功'})


@main_bp.route('/api/replies/<int:reply_id>', methods=['DELETE'])
@login_required
def delete_reply(reply_id):
    """删除回复"""
    from flask import jsonify
    from app.models import Reply
    from app import db
    
    reply = Reply.query.get_or_404(reply_id)
    
    # 只有作者本人可以删除
    if reply.user_id != current_user.id:
        return jsonify({'success': False, 'message': '无权删除此回复'}), 403
    
    reply.status = 'deleted'
    db.session.commit()
    
    return jsonify({'success': True, 'message': '删除成功'})


# ==================== VIP服务购买相关路由 ====================

@main_bp.route('/api/purchase', methods=['POST'])
@login_required
def purchase_service():
    """购买VIP服务"""
    from flask import jsonify
    from app.models import UserBalance
    from app import db
    from datetime import datetime
    
    data = request.get_json()
    service_name = data.get('service_name', '')
    service_type = data.get('service_type', '')
    amount = data.get('amount', 0)
    
    if not service_name or amount <= 0:
        return jsonify({'success': False, 'message': '参数错误'}), 400
    
    # 获取用户余额
    balance_info = UserBalance.query.filter_by(user_id=current_user.id).first()
    
    if not balance_info:
        balance_info = UserBalance(user_id=current_user.id, balance=0.0)
        db.session.add(balance_info)
        db.session.commit()
    
    # 检查余额是否充足
    if balance_info.balance < amount:
        return jsonify({
            'success': False, 
            'message': '余额不足，请先充值',
            'balance': balance_info.balance,
            'required': amount
        }), 400
    
    # 扣除余额
    balance_info.balance -= amount
    balance_info.total_spent += amount
    
    # 如果是VIP会员服务，更新VIP等级
    if service_type.startswith('vip_'):
        from datetime import timedelta
        if service_type == 'vip_silver':
            balance_info.vip_level = 1
        elif service_type == 'vip_gold':
            balance_info.vip_level = 2
        elif service_type == 'vip_diamond':
            balance_info.vip_level = 3
        
        # 设置VIP到期时间（一个月后）
        balance_info.vip_expire_at = datetime.utcnow() + timedelta(days=30)
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': '购买成功！',
        'service_name': service_name,
        'amount': amount,
        'new_balance': balance_info.balance
    })


@main_bp.route('/api/download-service-package')
@login_required
def download_service_package():
    """下载服务资料包（空壳压缩包）"""
    from flask import send_file
    import io
    import zipfile
    
    service_type = request.args.get('type', 'default')
    service_name = request.args.get('name', '服务资料包')
    
    # 创建内存中的ZIP文件
    memory_file = io.BytesIO()
    
    with zipfile.ZipFile(memory_file, 'w', zipfile.ZIP_DEFLATED) as zf:
        # 添加一个说明文件
        readme_content = f"""
========================================
        NeuOffer VIP 服务资料包
========================================

服务名称: {service_name}
服务类型: {service_type}
下载时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

========================================
        感谢您购买我们的服务！
========================================

本资料包包含以下内容：
1. 服务使用说明
2. 相关学习资料
3. 专属优惠码

如有任何问题，请联系客服：
- 客服微信：NeuOffer_VIP
- 客服邮箱：vip@neuoffer.com
- 工作时间：9:00-22:00

祝您求职顺利！
NeuOffer团队
"""
        zf.writestr('README.txt', readme_content.encode('utf-8'))
        
        # 添加一个空的资料目录说明
        materials_content = f"""
========================================
        {service_name} - 学习资料
========================================

资料正在准备中，请稍后查看...

您可以：
1. 登录官网查看在线课程
2. 联系专属客服获取更多资料
3. 加入VIP学习群获取最新内容

========================================
"""
        zf.writestr('materials/说明.txt', materials_content.encode('utf-8'))
        
        # 根据服务类型添加不同的占位内容
        if 'course' in service_type:
            zf.writestr('课程目录.txt', '课程列表正在更新中，请登录官网查看最新课程...'.encode('utf-8'))
        elif 'campus' in service_type:
            zf.writestr('校招信息.txt', '最新校招信息请关注官网公告...'.encode('utf-8'))
        elif 'enterprise' in service_type:
            zf.writestr('企业名录.txt', '合作企业名录正在更新中...'.encode('utf-8'))
        elif 'expert' in service_type:
            zf.writestr('专家介绍.txt', '专家导师信息请联系客服获取...'.encode('utf-8'))
        elif 'community' in service_type:
            zf.writestr('社群入口.txt', '请添加客服微信 NeuOffer_VIP 获取社群邀请链接...'.encode('utf-8'))
    
    memory_file.seek(0)
    
    # 生成文件名
    safe_name = service_name.replace('/', '_').replace('\\', '_')
    filename = f'NeuOffer_{safe_name}_资料包.zip'
    
    return send_file(
        memory_file,
        mimetype='application/zip',
        as_attachment=True,
        download_name=filename
    )


# ==================== 管理员功能 ====================

@main_bp.route('/alumni-manage')
@login_required
def alumni_manage():
    """学长去向管理（管理员）"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    from app.models import AlumniRecord
    records = AlumniRecord.query.order_by(AlumniRecord.created_at.desc()).all()
    return render_template('main/alumni_manage.html', records=records)

@main_bp.route('/alumni-manage/add', methods=['GET', 'POST'])
@login_required
def alumni_add():
    """添加学长去向"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    if request.method == 'POST':
        from app.models import AlumniRecord
        record = AlumniRecord(
            name=request.form.get('name'),
            student_id=request.form.get('student_id'),
            major=request.form.get('major'),
            graduation_year=request.form.get('graduation_year'),
            company=request.form.get('company'),
            position=request.form.get('position'),
            location=request.form.get('location'),
            salary_range=request.form.get('salary_range'),
            description=request.form.get('description')
        )
        db.session.add(record)
        db.session.commit()
        flash('学长去向添加成功！', 'success')
        return redirect(url_for('main.alumni_manage'))
    
    return render_template('main/alumni_form.html', record=None)

@main_bp.route('/alumni-manage/edit/<int:id>', methods=['GET', 'POST'])
@login_required
def alumni_edit(id):
    """编辑学长去向"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    from app.models import AlumniRecord
    record = AlumniRecord.query.get_or_404(id)
    
    if request.method == 'POST':
        record.name = request.form.get('name')
        record.student_id = request.form.get('student_id')
        record.major = request.form.get('major')
        record.graduation_year = request.form.get('graduation_year')
        record.company = request.form.get('company')
        record.position = request.form.get('position')
        record.location = request.form.get('location')
        record.salary_range = request.form.get('salary_range')
        record.description = request.form.get('description')
        db.session.commit()
        flash('学长去向更新成功！', 'success')
        return redirect(url_for('main.alumni_manage'))
    
    return render_template('main/alumni_form.html', record=record)

@main_bp.route('/alumni-manage/delete/<int:id>', methods=['POST'])
@login_required
def alumni_delete(id):
    """删除学长去向"""
    if current_user.role != 'admin':
        return {'error': '权限不足'}, 403
    
    from app.models import AlumniRecord
    record = AlumniRecord.query.get_or_404(id)
    db.session.delete(record)
    db.session.commit()
    flash('学长去向已删除', 'success')
    return redirect(url_for('main.alumni_manage'))

@main_bp.route('/shop-manage')
@login_required
def shop_manage():
    """解忧小铺管理（管理员）"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    from app.models import Post, Reply
    posts = Post.query.order_by(Post.created_at.desc()).limit(50).all()
    return render_template('main/shop_manage.html', posts=posts)

@main_bp.route('/shop-manage/delete-post/<int:id>', methods=['POST'])
@login_required
def shop_delete_post(id):
    """删除帖子"""
    if current_user.role != 'admin':
        return {'error': '权限不足'}, 403
    
    from app.models import Post
    post = Post.query.get_or_404(id)
    db.session.delete(post)
    db.session.commit()
    flash('帖子已删除', 'success')
    return redirect(url_for('main.shop_manage'))

@main_bp.route('/shop-manage/delete-reply/<int:id>', methods=['POST'])
@login_required
def shop_delete_reply(id):
    """删除回复"""
    if current_user.role != 'admin':
        return {'error': '权限不足'}, 403
    
    from app.models import Reply
    reply = Reply.query.get_or_404(id)
    db.session.delete(reply)
    db.session.commit()
    flash('回复已删除', 'success')
    return redirect(url_for('main.shop_manage'))
