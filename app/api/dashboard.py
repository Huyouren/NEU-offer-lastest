from sqlalchemy import func

from app.api import api_bp
from app.api.auth_utils import token_required
from app.api.responses import success
from app.models import Application, Job, User


@api_bp.route("/dashboard/summary", methods=["GET"])
@token_required
def dashboard_summary():
    total_users = User.query.count()
    total_jobs = Job.query.count()
    total_applications = Application.query.count()
    active_jobs = Job.query.filter_by(status="active").count()
    student_count = User.query.filter_by(role="student").count()
    company_count = User.query.filter_by(role="company").count()

    hot_companies = (
        Job.query.with_entities(Job.company_name, func.count(Job.id).label("job_count"))
        .group_by(Job.company_name)
        .order_by(func.count(Job.id).desc())
        .limit(8)
        .all()
    )
    locations = (
        Job.query.with_entities(Job.location, func.count(Job.id).label("job_count"))
        .group_by(Job.location)
        .order_by(func.count(Job.id).desc())
        .limit(8)
        .all()
    )

    return success(
        {
            "cards": {
                "total_users": total_users,
                "student_count": student_count,
                "company_count": company_count,
                "total_jobs": total_jobs,
                "active_jobs": active_jobs,
                "total_applications": total_applications,
            },
            "hot_companies": [{"company_name": item.company_name, "job_count": item.job_count} for item in hot_companies],
            "locations": [{"location": item.location, "job_count": item.job_count} for item in locations],
        },
        "仪表盘数据获取成功",
    )
