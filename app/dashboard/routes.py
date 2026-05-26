from flask import render_template, flash, redirect, url_for
from flask_login import login_required, current_user
from app.dashboard import dashboard_bp
from app.models import User, Job, Application
from sqlalchemy import func

@dashboard_bp.route('/')
@login_required
def index():
    """数据看板"""
    # 统计数据
    total_users = User.query.count()
    total_jobs = Job.query.count()
    total_applications = Application.query.count()
    active_jobs = Job.query.filter_by(status='active').count()
    
    return render_template('dashboard/stats.html',
                         total_users=total_users,
                         total_jobs=total_jobs,
                         total_applications=total_applications,
                         active_jobs=active_jobs)

@dashboard_bp.route('/stats')
@login_required
def stats():
    """平台数据页面"""
    # 统计数据
    total_users = User.query.count()
    total_jobs = Job.query.count()
    total_applications = Application.query.count()
    active_jobs = Job.query.filter_by(status='active').count()
    
    # 用户角色统计
    student_count = User.query.filter_by(role='student').count()
    company_count = User.query.filter_by(role='company').count()
    admin_count = User.query.filter_by(role='admin').count()
    
    # 投递状态统计
    pending_apps = Application.query.filter_by(status='pending').count()
    accepted_apps = Application.query.filter_by(status='accepted').count()
    rejected_apps = Application.query.filter_by(status='rejected').count()
    
    return render_template('dashboard/platform_stats.html',
                         total_users=total_users,
                         total_jobs=total_jobs,
                         total_applications=total_applications,
                         active_jobs=active_jobs,
                         student_count=student_count,
                         company_count=company_count,
                         admin_count=admin_count,
                         pending_apps=pending_apps,
                         accepted_apps=accepted_apps,
                         rejected_apps=rejected_apps)

@dashboard_bp.route('/hot-companies')
@login_required
def hot_companies():
    """热门企业页面"""
    # 获取发布岗位最多的企业
    from sqlalchemy import desc
    hot_companies_data = Job.query.with_entities(
        Job.company_name, 
        func.count(Job.id).label('job_count')
    ).group_by(Job.company_name).order_by(desc('job_count')).limit(10).all()
    
    return render_template('dashboard/hot_companies.html',
                         hot_companies=hot_companies_data)

@dashboard_bp.route('/calendar')
@login_required
def calendar():
    """求职日历页面"""
    # 示例求职事件数据
    events = [
        {'date': '2025-01-15', 'title': '春季校招启动', 'description': '各大企业开放申请'},
        {'date': '2025-01-20', 'title': '简历优化讲座', 'description': '线上直播'},
        {'date': '2025-01-25', 'title': '面试技巧分享', 'description': '嘉宾：BAT面试官'},
        {'date': '2025-02-01', 'title': '腾讯春招截止', 'description': '请及时投递'},
        {'date': '2025-02-10', 'title': '阿里校招宣讲会', 'description': '地点：东北大学'},
        {'date': '2025-02-15', 'title': '模拟面试活动', 'description': '限20人报名'},
    ]
    return render_template('dashboard/calendar.html', events=events)


@dashboard_bp.route('/daily-income')
@login_required
def daily_income():
    """今日入账页面"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    from datetime import datetime, timedelta, timezone
    from app.models import RechargeRecord
    
    # 获取今日充值记录（使用本地时区）
    # 计算今日的开始和结束时间（转换为UTC）
    local_tz_offset = 8  # 北京时间 UTC+8
    now_local = datetime.now(timezone(timedelta(hours=local_tz_offset)))
    today_start_local = now_local.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end_local = today_start_local + timedelta(days=1)
    
    # 转换为UTC时间进行查询
    today_start_utc = today_start_local.astimezone(timezone.utc).replace(tzinfo=None)
    today_end_utc = today_end_local.astimezone(timezone.utc).replace(tzinfo=None)
    
    today_records = RechargeRecord.query.filter(
        RechargeRecord.created_at >= today_start_utc,
        RechargeRecord.created_at < today_end_utc,
        RechargeRecord.status == 'success'
    ).order_by(RechargeRecord.created_at.desc()).all()
    
    # 统计今日数据
    today_income = sum(record.amount for record in today_records)  # 实际收入（用户支付金额）
    today_bonus = sum(record.bonus for record in today_records)  # 赠送金额
    today_total = today_income + today_bonus  # 总到账金额
    
    return render_template('dashboard/daily_income.html',
                         records=today_records,
                         today_income=today_income,
                         today_bonus=today_bonus,
                         today_total=today_total,
                         record_count=len(today_records))

@dashboard_bp.route('/system-overview')
@login_required
def system_overview():
    """系统总览页面"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    from datetime import date, timedelta
    import psutil
    
    # 核心指标
    total_users = User.query.count()
    total_jobs = Job.query.count()
    company_count = User.query.filter_by(role='company', is_verified=True).count()
    
    # 今日数据
    today = date.today()
    today_new_users = User.query.filter(func.date(User.created_at) == today).count()
    today_new_jobs = Job.query.filter(func.date(Job.created_at) == today).count()
    today_new_apps = Application.query.filter(func.date(Application.created_at) == today).count()
    
    # 日活跃用户（简化版：今日有操作的用户）
    # 这里可以根据实际情况调整
    dau = today_new_users + today_new_apps  # 简化计算
    
    # 服务器状态
    cpu_percent = psutil.cpu_percent(interval=1)
    memory = psutil.virtual_memory()
    memory_percent = memory.percent
    disk = psutil.disk_usage('/')
    disk_percent = disk.percent
    
    # 地区统计（基于岗位地点）
    location_stats = Job.query.with_entities(
        Job.location,
        func.count(Job.id).label('count')
    ).group_by(Job.location).order_by(func.count(Job.id).desc()).limit(10).all()
    
    return render_template('dashboard/system_overview.html',
                         total_users=total_users,
                         total_jobs=total_jobs,
                         company_count=company_count,
                         dau=dau,
                         today_new_users=today_new_users,
                         today_new_jobs=today_new_jobs,
                         today_new_apps=today_new_apps,
                         cpu_percent=cpu_percent,
                         memory_percent=memory_percent,
                         disk_percent=disk_percent,
                         location_stats=location_stats)

@dashboard_bp.route('/export-stats')
@login_required
def export_stats():
    """导出统计数据（Excel或PDF）"""
    if current_user.role != 'admin':
        flash('只有管理员才能访问此页面', 'danger')
        return redirect(url_for('main.index'))
    
    from flask import request, send_file
    from datetime import date, timedelta, datetime
    import io
    
    export_format = request.args.get('format', 'excel')
    
    # 收集数据
    total_users = User.query.count()
    company_count = User.query.filter_by(role='company', is_verified=True).count()
    student_count = User.query.filter_by(role='student').count()
    total_jobs = Job.query.count()
    active_jobs = Job.query.filter_by(status='active').count()
    total_applications = Application.query.count()
    
    today = date.today()
    today_new_users = User.query.filter(func.date(User.created_at) == today).count()
    today_new_jobs = Job.query.filter(func.date(Job.created_at) == today).count()
    today_new_apps = Application.query.filter(func.date(Application.created_at) == today).count()
    
    # 地区统计
    location_stats = Job.query.with_entities(
        Job.location,
        func.count(Job.id).label('count')
    ).group_by(Job.location).order_by(func.count(Job.id).desc()).limit(10).all()
    
    if export_format == 'excel':
        # 导出Excel
        try:
            from openpyxl import Workbook
            from openpyxl.styles import Font, Alignment, PatternFill
            
            wb = Workbook()
            ws = wb.active
            ws.title = "系统总览"
            
            # 标题
            ws['A1'] = 'NeuOffer 系统总览报告'
            ws['A1'].font = Font(size=16, bold=True)
            ws['A1'].alignment = Alignment(horizontal='center')
            ws.merge_cells('A1:D1')
            
            ws['A2'] = f'生成时间: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}'
            ws.merge_cells('A2:D2')
            
            # 核心指标
            row = 4
            ws[f'A{row}'] = '核心指标'
            ws[f'A{row}'].font = Font(bold=True, size=14)
            ws[f'A{row}'].fill = PatternFill(start_color='E0E0E0', end_color='E0E0E0', fill_type='solid')
            ws.merge_cells(f'A{row}:D{row}')
            
            row += 1
            metrics = [
                ('平台总用户', total_users),
                ('学生用户', student_count),
                ('企业用户', company_count),
                ('总岗位数', total_jobs),
                ('活跃岗位', active_jobs),
                ('总申请数', total_applications),
            ]
            
            for label, value in metrics:
                ws[f'A{row}'] = label
                ws[f'B{row}'] = value
                row += 1
            
            # 今日数据
            row += 1
            ws[f'A{row}'] = '今日数据'
            ws[f'A{row}'].font = Font(bold=True, size=14)
            ws[f'A{row}'].fill = PatternFill(start_color='E0E0E0', end_color='E0E0E0', fill_type='solid')
            ws.merge_cells(f'A{row}:D{row}')
            
            row += 1
            today_metrics = [
                ('今日新增用户', today_new_users),
                ('今日新增岗位', today_new_jobs),
                ('今日新增申请', today_new_apps),
            ]
            
            for label, value in today_metrics:
                ws[f'A{row}'] = label
                ws[f'B{row}'] = value
                row += 1
            
            # 地区分布
            row += 1
            ws[f'A{row}'] = '招聘活跃地区 TOP10'
            ws[f'A{row}'].font = Font(bold=True, size=14)
            ws[f'A{row}'].fill = PatternFill(start_color='E0E0E0', end_color='E0E0E0', fill_type='solid')
            ws.merge_cells(f'A{row}:D{row}')
            
            row += 1
            ws[f'A{row}'] = '排名'
            ws[f'B{row}'] = '地区'
            ws[f'C{row}'] = '岗位数量'
            ws[f'A{row}'].font = Font(bold=True)
            ws[f'B{row}'].font = Font(bold=True)
            ws[f'C{row}'].font = Font(bold=True)
            
            row += 1
            for idx, (location, count) in enumerate(location_stats, 1):
                ws[f'A{row}'] = idx
                ws[f'B{row}'] = location
                ws[f'C{row}'] = count
                row += 1
            
            # 调整列宽
            ws.column_dimensions['A'].width = 20
            ws.column_dimensions['B'].width = 20
            ws.column_dimensions['C'].width = 15
            ws.column_dimensions['D'].width = 15
            
            # 保存到内存
            output = io.BytesIO()
            wb.save(output)
            output.seek(0)
            
            return send_file(
                output,
                mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                as_attachment=True,
                download_name=f'系统总览_{today}.xlsx'
            )
        except ImportError:
            flash('Excel导出功能需要安装 openpyxl 库', 'danger')
            return redirect(url_for('dashboard.system_overview'))
    
    elif export_format == 'pdf':
        # 导出PDF
        try:
            from reportlab.lib.pagesizes import A4
            from reportlab.lib import colors
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
            from reportlab.pdfbase import pdfmetrics
            from reportlab.pdfbase.ttfonts import TTFont
            
            output = io.BytesIO()
            doc = SimpleDocTemplate(output, pagesize=A4)
            elements = []
            styles = getSampleStyleSheet()
            
            # 标题
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontSize=24,
                textColor=colors.HexColor('#667eea'),
                spaceAfter=30,
                alignment=1  # 居中
            )
            
            elements.append(Paragraph('NeuOffer 系统总览报告', title_style))
            elements.append(Paragraph(f'生成时间: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}', styles['Normal']))
            elements.append(Spacer(1, 20))
            
            # 核心指标表格
            elements.append(Paragraph('核心指标', styles['Heading2']))
            metrics_data = [
                ['指标', '数值'],
                ['平台总用户', str(total_users)],
                ['学生用户', str(student_count)],
                ['企业用户', str(company_count)],
                ['总岗位数', str(total_jobs)],
                ['活跃岗位', str(active_jobs)],
                ['总申请数', str(total_applications)],
            ]
            
            metrics_table = Table(metrics_data, colWidths=[200, 200])
            metrics_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 14),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black)
            ]))
            elements.append(metrics_table)
            elements.append(Spacer(1, 20))
            
            # 今日数据
            elements.append(Paragraph('今日数据', styles['Heading2']))
            today_data = [
                ['指标', '数值'],
                ['今日新增用户', str(today_new_users)],
                ['今日新增岗位', str(today_new_jobs)],
                ['今日新增申请', str(today_new_apps)],
            ]
            
            today_table = Table(today_data, colWidths=[200, 200])
            today_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 14),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black)
            ]))
            elements.append(today_table)
            elements.append(Spacer(1, 20))
            
            # 地区分布
            elements.append(Paragraph('招聘活跃地区 TOP10', styles['Heading2']))
            location_data = [['排名', '地区', '岗位数量']]
            for idx, (location, count) in enumerate(location_stats, 1):
                location_data.append([str(idx), location, str(count)])
            
            location_table = Table(location_data, colWidths=[100, 200, 100])
            location_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 14),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black)
            ]))
            elements.append(location_table)
            
            # 生成PDF
            doc.build(elements)
            output.seek(0)
            
            return send_file(
                output,
                mimetype='application/pdf',
                as_attachment=True,
                download_name=f'系统总览_{today}.pdf'
            )
        except ImportError:
            flash('PDF导出功能需要安装 reportlab 库', 'danger')
            return redirect(url_for('dashboard.system_overview'))
    
    flash('不支持的导出格式', 'danger')
    return redirect(url_for('dashboard.system_overview'))
