from flask import render_template, request, redirect, url_for, flash, jsonify
from flask_login import login_required, current_user
from app.jobs import jobs_bp
from app.models import Job, Application, Resume
from app import db

@jobs_bp.route('/')
@jobs_bp.route('/list')
def job_list():
    """岗位列表页面"""
    # 获取筛选参数
    job_type = request.args.get('type', '')
    location = request.args.get('location', '')
    keyword = request.args.get('keyword', '')
    page = request.args.get('page', 1, type=int)
    
    # 构建查询
    query = Job.query.filter_by(status='active')
    
    if job_type:
        query = query.filter_by(job_type=job_type)
    
    if location:
        query = query.filter(Job.location.contains(location))
    
    if keyword:
        query = query.filter(
            db.or_(
                Job.title.contains(keyword),
                Job.company_name.contains(keyword),
                Job.description.contains(keyword)
            )
        )
    
    # 分页
    pagination = query.order_by(Job.created_at.desc()).paginate(
        page=page,
        per_page=12,
        error_out=False
    )
    
    jobs = pagination.items
    
    return render_template('jobs/job_list.html', 
                         jobs=jobs, 
                         pagination=pagination,
                         job_type=job_type,
                         location=location,
                         keyword=keyword)

@jobs_bp.route('/<int:job_id>')
def job_detail(job_id):
    """岗位详情页面"""
    job = Job.query.get_or_404(job_id)
    
    # 检查当前用户是否已投递
    has_applied = False
    resume_complete = None
    resume_missing = []
    if current_user.is_authenticated:
        has_applied = Application.query.filter_by(
            job_id=job_id,
            user_id=current_user.id
        ).first() is not None
        resume = Resume.query.filter_by(user_id=current_user.id).first()
        if resume:
            resume_complete = resume.is_complete
            if not resume_complete:
                resume_missing = resume.missing_fields()
        else:
            resume_complete = False
            resume_missing = ['尚未创建简历']
    
    # 推荐相似岗位
    similar_jobs = Job.query.filter(
        Job.id != job_id,
        Job.status == 'active',
        db.or_(
            Job.company_name == job.company_name,
            Job.location == job.location
        )
    ).limit(3).all()
    
    return render_template('jobs/job_detail.html', 
                         job=job, 
                         has_applied=has_applied,
                         resume_complete=resume_complete,
                         resume_missing=resume_missing,
                         similar_jobs=similar_jobs)


@jobs_bp.route('/<int:job_id>/apply', methods=['POST'])
@login_required
def apply_job(job_id):
    """提交岗位投递，需有完整简历"""
    job = Job.query.get_or_404(job_id)

    if current_user.role == 'company':
        flash('企业用户无法投递岗位，请使用学生账号。', 'warning')
        return redirect(url_for('jobs.job_detail', job_id=job_id))

    resume = Resume.query.filter_by(user_id=current_user.id).first()
    if not resume or not resume.is_complete:
        missing = resume.missing_fields() if resume else ['请先创建简历']
        flash(f"请先完善简历后再投递：{', '.join(missing)}", 'warning')
        return redirect(url_for('main.resume_edit', next=url_for('jobs.job_detail', job_id=job_id)))

    existing = Application.query.filter_by(job_id=job_id, user_id=current_user.id).first()
    if existing:
        flash('你已投递该岗位，无需重复提交。', 'info')
        return redirect(url_for('jobs.job_detail', job_id=job_id))

    application = Application(
        job_id=job_id,
        user_id=current_user.id,
        status='submitted',
        cover_letter=resume.summary or resume.intention or ''
    )
    db.session.add(application)
    db.session.commit()

    flash('投递成功！我们已附上你的简历信息。', 'success')
    return redirect(url_for('jobs.job_detail', job_id=job_id))

@jobs_bp.route('/post', methods=['GET', 'POST'])
@login_required
def post_job():
    """发布岗位"""
    if current_user.role != 'company' and current_user.role != 'admin':
        flash('只有企业用户才能发布岗位', 'warning')
        return redirect(url_for('main.index'))
    
    if request.method == 'POST':
        title = request.form.get('title')
        job_type = request.form.get('job_type')
        location = request.form.get('location')
        salary_range = request.form.get('salary_range')
        description = request.form.get('description')
        requirements = request.form.get('requirements')
        
        # 验证
        if not all([title, job_type, location, description]):
            flash('请填写所有必填项', 'danger')
            return redirect(url_for('jobs.post_job'))
        
        # 创建岗位
        job = Job(
            title=title,
            company_name=current_user.company_name or '未知公司',
            job_type=job_type,
            location=location,
            salary_range=salary_range,
            description=description,
            requirements=requirements,
            publisher_id=current_user.id
        )
        
        db.session.add(job)
        db.session.commit()
        
        flash('岗位发布成功！', 'success')
        return redirect(url_for('jobs.job_detail', job_id=job.id))
    
    return render_template('jobs/post_job.html')

@jobs_bp.route('/my-jobs')
@login_required
def my_jobs():
    """我发布的岗位"""
    if current_user.role != 'company' and current_user.role != 'admin':
        flash('只有企业用户才能查看发布的岗位', 'warning')
        return redirect(url_for('main.index'))
    
    page = request.args.get('page', 1, type=int)
    
    pagination = Job.query.filter_by(publisher_id=current_user.id).order_by(
        Job.created_at.desc()
    ).paginate(page=page, per_page=10, error_out=False)
    
    jobs = pagination.items
    
    return render_template('jobs/my_jobs.html', jobs=jobs, pagination=pagination)

@jobs_bp.route('/<int:job_id>/edit', methods=['GET', 'POST'])
@login_required
def edit_job(job_id):
    """编辑岗位"""
    job = Job.query.get_or_404(job_id)
    
    # 权限检查
    if job.publisher_id != current_user.id and current_user.role != 'admin':
        flash('您没有权限编辑此岗位', 'danger')
        return redirect(url_for('jobs.job_detail', job_id=job_id))
    
    if request.method == 'POST':
        job.title = request.form.get('title')
        job.job_type = request.form.get('job_type')
        job.location = request.form.get('location')
        job.salary_range = request.form.get('salary_range')
        job.description = request.form.get('description')
        job.requirements = request.form.get('requirements')
        job.status = request.form.get('status', 'active')
        
        db.session.commit()
        
        flash('岗位更新成功！', 'success')
        return redirect(url_for('jobs.job_detail', job_id=job.id))
    
    return render_template('jobs/edit_job.html', job=job)

@jobs_bp.route('/<int:job_id>/delete', methods=['POST'])
@login_required
def delete_job(job_id):
    """删除岗位"""
    job = Job.query.get_or_404(job_id)
    
    # 权限检查
    if job.publisher_id != current_user.id and current_user.role != 'admin':
        return jsonify({'error': '没有权限删除此岗位'}), 403
    
    db.session.delete(job)
    db.session.commit()
    
    flash('岗位已删除', 'success')
    return redirect(url_for('jobs.my_jobs'))

@jobs_bp.route('/<int:job_id>/toggle-status', methods=['POST'])
@login_required
def toggle_status(job_id):
    """切换岗位状态（开启/关闭）"""
    job = Job.query.get_or_404(job_id)
    
    # 权限检查
    if job.publisher_id != current_user.id and current_user.role != 'admin':
        return jsonify({'error': '没有权限'}), 403
    
    # 切换状态
    job.status = 'closed' if job.status == 'active' else 'active'
    db.session.commit()
    
    return jsonify({
        'success': True,
        'status': job.status,
        'message': f'岗位已{"关闭" if job.status == "closed" else "开启"}'
    })

@jobs_bp.route('/search')
def search():
    """岗位搜索API"""
    keyword = request.args.get('q', '')
    
    if not keyword:
        return jsonify({'jobs': []})
    
    jobs = Job.query.filter(
        Job.status == 'active',
        db.or_(
            Job.title.contains(keyword),
            Job.company_name.contains(keyword)
        )
    ).limit(10).all()
    
    results = [{
        'id': job.id,
        'title': job.title,
        'company': job.company_name,
        'location': job.location,
        'type': job.job_type
    } for job in jobs]
    
    return jsonify({'jobs': results})