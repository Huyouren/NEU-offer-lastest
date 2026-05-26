from flask_wtf import FlaskForm
from wtforms import StringField, TextAreaField, SelectField, DateTimeField, SubmitField
from wtforms.validators import DataRequired, Length
from datetime import datetime

class JobForm(FlaskForm):
    """岗位发布表单"""
    title = StringField('岗位名称', validators=[DataRequired(), Length(1, 200)])
    company_name = StringField('企业名称', validators=[DataRequired(), Length(1, 200)])
    
    job_type = SelectField('岗位类型', choices=[
        ('internship', '实习'),
        ('fulltime', '全职'),
        ('parttime', '兼职')
    ], validators=[DataRequired()])
    
    location = StringField('工作地点', validators=[DataRequired(), Length(1, 100)])
    salary_range = StringField('薪资范围', validators=[Length(0, 100)])
    
    description = TextAreaField('岗位描述', validators=[DataRequired()])
    requirements = TextAreaField('岗位要求')
    
    deadline = DateTimeField('截止日期', format='%Y-%m-%d', default=datetime.utcnow)
    
    submit = SubmitField('发布岗位')