from flask_wtf import FlaskForm
from wtforms import StringField, PasswordField, BooleanField, SubmitField, SelectField, TextAreaField
from wtforms.validators import DataRequired, Email, EqualTo, Length, ValidationError
from app.models import User

class LoginForm(FlaskForm):
    """登录表单"""
    username = StringField('用户名', validators=[DataRequired(), Length(1, 64)])
    password = PasswordField('密码', validators=[DataRequired()])
    remember_me = BooleanField('记住我')
    submit = SubmitField('登录')

class RegisterForm(FlaskForm):
    """注册表单"""
    username = StringField('用户名', validators=[DataRequired(), Length(3, 64)])
    email = StringField('邮箱', validators=[DataRequired(), Email()])
    password = PasswordField('密码', validators=[DataRequired(), Length(6, 128)])
    password2 = PasswordField('确认密码', validators=[DataRequired(), EqualTo('password', message='两次密码必须一致')])
    
    role = SelectField('角色', choices=[
        ('student', '学生'),
        ('company', '企业')
    ], validators=[DataRequired()])
    
    # 学生信息
    real_name = StringField('真实姓名')
    student_id = StringField('学号')
    major = StringField('专业')
    grade = SelectField('年级', choices=[
        ('', '请选择'),
        ('2021', '2021级'),
        ('2022', '2022级'),
        ('2023', '2023级'),
        ('2024', '2024级')
    ])
    
    # 企业信息
    company_name = StringField('企业名称')
    company_description = TextAreaField('企业简介')
    
    submit = SubmitField('注册')
    
    def validate_username(self, field):
        if User.query.filter_by(username=field.data).first():
            raise ValidationError('用户名已存在')
    
    def validate_email(self, field):
        if User.query.filter_by(email=field.data).first():
            raise ValidationError('邮箱已被注册')