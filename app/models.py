from app import db
from flask_login import UserMixin
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

class User(UserMixin, db.Model):
    """用户模型"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='student')
    
    # 学生专属字段
    real_name = db.Column(db.String(100), nullable=True)
    student_id = db.Column(db.String(20), unique=True, nullable=True)
    major = db.Column(db.String(100), nullable=True)
    grade = db.Column(db.String(20), nullable=True)
    
    # 企业专属字段
    company_name = db.Column(db.String(200), nullable=True)
    company_description = db.Column(db.Text, nullable=True)
    is_verified = db.Column(db.Boolean, default=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    applications = db.relationship('Application', backref='applicant', lazy='dynamic')
    jobs = db.relationship('Job', backref='publisher', lazy='dynamic')
    resume = db.relationship('Resume', backref='user', uselist=False, cascade='all, delete-orphan')
    
    def set_password(self, password):
        """设置密码"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """验证密码"""
        return check_password_hash(self.password_hash, password)
    
    def __repr__(self):
        return f'<User {self.username}>'


class PointsAccount(db.Model):
    """积分账户模型"""
    __tablename__ = 'points_accounts'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    balance = db.Column(db.Integer, default=0)
    total_earned = db.Column(db.Integer, default=0)
    total_spent = db.Column(db.Integer, default=0)
    login_streak = db.Column(db.Integer, default=0)
    last_login_reward_date = db.Column(db.Date, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('points_account', uselist=False))

    def __repr__(self):
        return f'<PointsAccount user_id={self.user_id} balance={self.balance}>'


class PointsTransaction(db.Model):
    """积分流水模型"""
    __tablename__ = 'points_transactions'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    type = db.Column(db.String(20), nullable=False)  # earn / spend
    action = db.Column(db.String(50), nullable=False)
    points = db.Column(db.Integer, nullable=False)
    balance_after = db.Column(db.Integer, nullable=False)
    description = db.Column(db.String(255))

    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    user = db.relationship('User', backref=db.backref('points_transactions', lazy='dynamic'))

    def __repr__(self):
        return f'<PointsTransaction {self.id} {self.action}>'


class PointsProduct(db.Model):
    """积分商品模型"""
    __tablename__ = 'points_products'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    points_price = db.Column(db.Integer, nullable=False)
    stock = db.Column(db.Integer, default=0)
    image_url = db.Column(db.String(255), default='')
    category = db.Column(db.String(50), default='general')
    is_active = db.Column(db.Boolean, default=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f'<PointsProduct {self.name}>'


class PointsOrder(db.Model):
    """积分兑换订单模型"""
    __tablename__ = 'points_orders'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('points_products.id'), nullable=False)
    points_spent = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(20), default='pending')
    receiver_name = db.Column(db.String(100))
    receiver_phone = db.Column(db.String(30))
    shipping_address = db.Column(db.String(255))
    notes = db.Column(db.String(255))
    redeemed_at = db.Column(db.DateTime, default=datetime.utcnow)
    fulfilled_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('points_orders', lazy='dynamic'))
    product = db.relationship('PointsProduct', backref=db.backref('orders', lazy='dynamic'))

    def __repr__(self):
        return f'<PointsOrder {self.id} product_id={self.product_id}>'

class Job(db.Model):
    """岗位模型"""
    __tablename__ = 'jobs'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False, index=True)
    company_name = db.Column(db.String(200), nullable=False, index=True)
    job_type = db.Column(db.String(50), nullable=False)
    location = db.Column(db.String(100), nullable=False)
    salary_range = db.Column(db.String(100))
    description = db.Column(db.Text, nullable=False)
    requirements = db.Column(db.Text)
    status = db.Column(db.String(20), default='active')
    
    publisher_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    applications = db.relationship('Application', backref='job', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Job {self.title}>'

class Application(db.Model):
    """投递记录模型"""
    __tablename__ = 'applications'
    
    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey('jobs.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    status = db.Column(db.String(20), default='pending')
    cover_letter = db.Column(db.Text)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    __table_args__ = (
        db.UniqueConstraint('job_id', 'user_id', name='unique_job_user'),
    )
    
    def __repr__(self):
        return f'<Application {self.id}>'


class Resume(db.Model):
    """用户简历模型"""
    __tablename__ = 'resumes'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)

    full_name = db.Column(db.String(100), nullable=True)
    phone = db.Column(db.String(30), nullable=True)
    email = db.Column(db.String(120), nullable=True)
    intention = db.Column(db.String(200), nullable=True)  # 求职意向
    education = db.Column(db.Text, nullable=True)
    experience = db.Column(db.Text, nullable=True)
    projects = db.Column(db.Text, nullable=True)
    skills = db.Column(db.Text, nullable=True)
    summary = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def missing_fields(self):
        """返回缺失的必填字段中文列表"""
        missing = []
        if not (self.full_name or '').strip():
            missing.append('姓名')
        if not (self.phone or '').strip():
            missing.append('联系电话')
        if not (self.email or '').strip():
            missing.append('邮箱')
        if not (self.intention or '').strip():
            missing.append('求职意向')
        if not (self.education or '').strip():
            missing.append('教育经历')
        if not (self.skills or '').strip():
            missing.append('技能特长')
        return missing

    @property
    def is_complete(self):
        return len(self.missing_fields()) == 0

    def __repr__(self):
        return f'<Resume user_id={self.user_id}>'


class UserBalance(db.Model):
    """用户余额模型"""
    __tablename__ = 'user_balances'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    balance = db.Column(db.Float, default=0.0)  # 当前余额
    total_recharged = db.Column(db.Float, default=0.0)  # 累计充值
    total_spent = db.Column(db.Float, default=0.0)  # 累计消费
    vip_level = db.Column(db.Integer, default=0)  # VIP等级 0-普通 1-基础 2-高级 3-尊享
    vip_expire_at = db.Column(db.DateTime, nullable=True)  # VIP过期时间
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    user = db.relationship('User', backref=db.backref('balance_info', uselist=False))
    
    def __repr__(self):
        return f'<UserBalance user_id={self.user_id} balance={self.balance}>'


class RechargeRecord(db.Model):
    """充值记录模型"""
    __tablename__ = 'recharge_records'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)  # 充值金额
    bonus = db.Column(db.Float, default=0.0)  # 赠送金额
    payment_method = db.Column(db.String(20), nullable=False)  # 支付方式: wechat/alipay
    status = db.Column(db.String(20), default='pending')  # pending/success/failed
    order_no = db.Column(db.String(64), unique=True, nullable=False)  # 订单号
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    completed_at = db.Column(db.DateTime, nullable=True)
    
    # 关系
    user = db.relationship('User', backref=db.backref('recharge_records', lazy='dynamic'))
    
    def __repr__(self):
        return f'<RechargeRecord {self.order_no}>'


class Post(db.Model):
    """帖子模型（解忧小铺树洞）"""
    __tablename__ = 'posts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), default='general')  # 分类: general/interview/resume/offer/life
    tags = db.Column(db.String(200))  # 标签，逗号分隔
    is_anonymous = db.Column(db.Boolean, default=False)  # 是否匿名
    view_count = db.Column(db.Integer, default=0)  # 浏览次数
    like_count = db.Column(db.Integer, default=0)  # 点赞数
    is_pinned = db.Column(db.Boolean, default=False)  # 是否置顶
    is_featured = db.Column(db.Boolean, default=False)  # 是否精华
    status = db.Column(db.String(20), default='active')  # active/deleted/hidden
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    author = db.relationship('User', backref=db.backref('posts', lazy='dynamic'))
    replies = db.relationship('Reply', backref='post', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Post {self.title}>'


class Reply(db.Model):
    """回复模型"""
    __tablename__ = 'replies'
    
    id = db.Column(db.Integer, primary_key=True)
    post_id = db.Column(db.Integer, db.ForeignKey('posts.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    parent_id = db.Column(db.Integer, db.ForeignKey('replies.id'), nullable=True)  # 支持回复的回复
    content = db.Column(db.Text, nullable=False)
    is_anonymous = db.Column(db.Boolean, default=False)
    like_count = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default='active')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    author = db.relationship('User', backref=db.backref('replies', lazy='dynamic'))
    children = db.relationship('Reply', backref=db.backref('parent', remote_side=[id]), lazy='dynamic')
    
    def __repr__(self):
        return f'<Reply {self.id}>'


class PostLike(db.Model):
    """帖子/回复点赞记录"""
    __tablename__ = 'post_likes'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    post_id = db.Column(db.Integer, db.ForeignKey('posts.id'), nullable=True)
    reply_id = db.Column(db.Integer, db.ForeignKey('replies.id'), nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    __table_args__ = (
        db.UniqueConstraint('user_id', 'post_id', name='unique_user_post_like'),
        db.UniqueConstraint('user_id', 'reply_id', name='unique_user_reply_like'),
    )


class AlumniRecord(db.Model):
    """学长去向记录模型"""
    __tablename__ = 'alumni_records'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)  # 学长姓名
    student_id = db.Column(db.String(20))  # 学号
    major = db.Column(db.String(100))  # 专业
    graduation_year = db.Column(db.String(10))  # 毕业年份
    company = db.Column(db.String(200), nullable=False)  # 就职公司
    position = db.Column(db.String(100))  # 职位
    location = db.Column(db.String(100))  # 工作地点
    salary_range = db.Column(db.String(50))  # 薪资范围
    description = db.Column(db.Text)  # 备注说明
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<AlumniRecord {self.name} - {self.company}>'
