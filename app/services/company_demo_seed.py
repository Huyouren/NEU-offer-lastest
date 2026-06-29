from app import db
from app.models import Application, Job


def ensure_company_console_demo_data(company_user, students):
    """保障企业工作台有可演示的岗位和候选人数据。"""
    if not company_user:
        return

    demo_jobs = [
        {
            "title": "云计算后端工程师",
            "job_type": "fulltime",
            "location": "深圳",
            "salary_range": "18k-28k",
            "description": "参与云基础设施、微服务平台和企业级 API 的研发，负责高可用服务设计与性能优化。",
            "requirements": "熟悉 Python/Java 任一语言，理解数据库、缓存、消息队列和基础算法。",
            "status": "active",
        },
        {
            "title": "AI 算法实习生",
            "job_type": "internship",
            "location": "沈阳",
            "salary_range": "250-350元/天",
            "description": "参与校园招聘场景下的智能匹配、简历解析和推荐模型实验。",
            "requirements": "了解机器学习基础，熟悉 Python，有 PyTorch 或数据分析项目经验优先。",
            "status": "active",
        },
        {
            "title": "前端工程师",
            "job_type": "fulltime",
            "location": "北京",
            "salary_range": "16k-26k",
            "description": "负责招聘管理后台、数据看板和候选人协作体验建设。",
            "requirements": "熟悉 TypeScript、Angular 或 Vue，关注组件化、工程化和用户体验。",
            "status": "active",
        },
        {
            "title": "产品运营管培生",
            "job_type": "fulltime",
            "location": "上海",
            "salary_range": "12k-18k",
            "description": "围绕校园招聘活动、企业品牌传播和候选人转化链路进行运营分析。",
            "requirements": "具备清晰表达和数据分析能力，有校园活动或社群运营经验优先。",
            "status": "closed",
        },
    ]

    ensured_jobs = []
    for item in demo_jobs:
        job = Job.query.filter_by(title=item["title"], publisher_id=company_user.id).first()
        if not job:
            job = Job(
                title=item["title"],
                company_name=company_user.company_name or company_user.username,
                publisher_id=company_user.id,
            )
            db.session.add(job)

        job.company_name = company_user.company_name or company_user.username
        job.job_type = item["job_type"]
        job.location = item["location"]
        job.salary_range = item["salary_range"]
        job.description = item["description"]
        job.requirements = item["requirements"]
        job.status = item["status"]
        ensured_jobs.append(job)

    db.session.flush()

    demo_applications = [
        (students[0] if len(students) > 0 else None, ensured_jobs[0], "submitted", "我完成过 Flask + Angular 前后端分离项目，希望参与云服务平台研发。"),
        (students[1] if len(students) > 1 else None, ensured_jobs[0], "viewed", "我熟悉 Java、MySQL 和 Redis，想投递后端工程师方向。"),
        (students[2] if len(students) > 2 else None, ensured_jobs[1], "interview", "我做过 PyTorch 图像分类和推荐系统课程项目，希望申请 AI 实习。"),
        (students[0] if len(students) > 0 else None, ensured_jobs[2], "accepted", "我有 TypeScript 和组件库经验，希望加入前端工程团队。"),
        (students[1] if len(students) > 1 else None, ensured_jobs[3], "rejected", "我组织过学院就业分享会，也参与过社群运营。"),
    ]

    created = 0
    for student, job, status, cover_letter in demo_applications:
        if not student or not job:
            continue
        application = Application.query.filter_by(user_id=student.id, job_id=job.id).first()
        if not application:
            application = Application(user_id=student.id, job_id=job.id)
            db.session.add(application)
            created += 1
        application.status = status
        application.cover_letter = cover_letter

    db.session.commit()
    return {
        "jobs": len(ensured_jobs),
        "created_applications": created,
    }
