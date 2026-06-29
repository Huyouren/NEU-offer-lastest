from flask import render_template, redirect, url_for, flash, abort
from flask_login import login_required, current_user
from app.applications import applications_bp
from app.applications.forms import ApplicationForm
from app.models import Job, Application
from app import db

@applications_bp.route('/apply/<int:job_id>', methods=['GET', 'POST'])
@login_required
def apply(job_id):
    """投递岗位"""
    if current_user.role != 'student':
        flash('只有学生用户才能投递岗位', 'warning')
        return redirect(url_for('main.index'))
    
    job = Job.query.get_or_404(job_id)
    
    # 检查是否已投递
    existing = Application.query.filter_by(user_id=current_user.id, job_id=job_id).first()
    if existing:
        flash('您已经投递过这个岗位了', 'warning')
        return redirect(url_for('jobs.detail', job_id=job_id))
    
    form = ApplicationForm()
    if form.validate_on_submit():
        cover_letter = form.resume_text.data
        if form.cover_letter.data:
            cover_letter = f"{cover_letter}\n\n求职信：{form.cover_letter.data}"
        application = Application(
            user_id=current_user.id,
            job_id=job_id,
            cover_letter=cover_letter
        )
        db.session.add(application)
        db.session.commit()
        
        flash('投递成功！企业会尽快查看您的申请', 'success')
        return redirect(url_for('applications.my_applications'))
    
    return render_template('applications/apply.html', form=form, job=job)

@applications_bp.route('/my_applications')
@login_required
def my_applications():
    """我的投递记录"""
    if current_user.role != 'student':
        flash('只有学生用户才能查看此页面', 'warning')
        return redirect(url_for('main.index'))
    
    applications = Application.query.filter_by(user_id=current_user.id)\
        .order_by(Application.created_at.desc()).all()
    
    return render_template('applications/my_applications.html', applications=applications)

@applications_bp.route('/manage/<int:job_id>')
@login_required
def manage(job_id):
    """管理岗位的申请（企业用户）"""
    job = Job.query.get_or_404(job_id)
    
    # 权限检查
    if current_user.id != job.poster_id and current_user.role != 'admin':
        abort(403)
    
    applications = Application.query.filter_by(job_id=job_id)\
        .order_by(Application.created_at.desc()).all()
    
    return render_template('applications/manage.html', job=job, applications=applications)

@applications_bp.route('/<int:app_id>/update_status/<status>')
@login_required
def update_status(app_id, status):
    """更新申请状态"""
    application = Application.query.get_or_404(app_id)
    job = application.job
    
    # 权限检查
    if current_user.id != job.poster_id and current_user.role != 'admin':
        abort(403)
    
    if status in ['pending', 'accepted', 'rejected']:
        application.status = status
        db.session.commit()
        flash('状态更新成功', 'success')
    
    return redirect(url_for('applications.manage', job_id=job.id))
