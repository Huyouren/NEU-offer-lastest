from flask_wtf import FlaskForm
from wtforms import TextAreaField, SubmitField
from wtforms.validators import DataRequired, Length

class ApplicationForm(FlaskForm):
    """投递申请表单"""
    resume_text = TextAreaField('个人简历', validators=[DataRequired(), Length(10, 5000)], 
                                description='请简要介绍您的教育背景、技能特长、项目经验等')
    cover_letter = TextAreaField('求职信', validators=[Length(0, 2000)],
                                 description='可选：说明您为什么适合这个岗位')
    submit = SubmitField('提交申请')