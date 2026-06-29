from flask import request
from sqlalchemy import func

from app.api import api_bp
from app.api.auth_utils import current_api_user, roles_required
from app.api.responses import success
from app.api.serializers import serialize_application, serialize_job, serialize_user
from app.models import Application, Job


APPLICATION_STATUSES = ["submitted", "pending", "viewed", "interview", "accepted", "rejected"]


def _company_jobs_query(user):
    query = Job.query
    if user.role != "admin":
        query = query.filter(Job.publisher_id == user.id)
    return query


def _company_applications_query(user):
    query = Application.query.join(Job, Application.job_id == Job.id)
    if user.role != "admin":
        query = query.filter(Job.publisher_id == user.id)
    return query


@api_bp.route("/company/overview", methods=["GET"])
@roles_required("company", "admin")
def company_overview():
    user = current_api_user()
    jobs_query = _company_jobs_query(user)
    applications_query = _company_applications_query(user)

    total_jobs = jobs_query.count()
    active_jobs = jobs_query.filter(Job.status == "active").count()
    total_applications = applications_query.count()
    pipeline = {status: 0 for status in APPLICATION_STATUSES}

    status_counts = (
        applications_query.with_entities(Application.status, func.count(Application.id))
        .group_by(Application.status)
        .all()
    )
    for status, count in status_counts:
        pipeline[status or "pending"] = count

    jobs = jobs_query.order_by(Job.updated_at.desc(), Job.created_at.desc()).all()
    recent_applications = (
        applications_query.order_by(Application.updated_at.desc(), Application.created_at.desc())
        .limit(8)
        .all()
    )

    return success(
        {
            "profile": serialize_user(user),
            "cards": {
                "total_jobs": total_jobs,
                "active_jobs": active_jobs,
                "closed_jobs": max(total_jobs - active_jobs, 0),
                "total_applications": total_applications,
                "pending_applications": pipeline.get("submitted", 0) + pipeline.get("pending", 0),
                "interview_applications": pipeline.get("interview", 0),
                "accepted_applications": pipeline.get("accepted", 0),
            },
            "pipeline": pipeline,
            "jobs": [serialize_job(job) for job in jobs],
            "recent_applications": [serialize_application(item) for item in recent_applications],
        },
        "企业工作台数据获取成功",
    )


@api_bp.route("/company/applications", methods=["GET"])
@roles_required("company", "admin")
def company_applications():
    user = current_api_user()
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 12, type=int), 1), 50)
    status = (request.args.get("status") or "").strip()
    job_id = request.args.get("job_id", type=int)
    query = _company_applications_query(user)

    if status and status != "all":
        query = query.filter(Application.status == status)
    if job_id:
        query = query.filter(Application.job_id == job_id)

    pagination = query.order_by(Application.updated_at.desc(), Application.created_at.desc()).paginate(
        page=page,
        per_page=per_page,
        error_out=False,
    )

    return success(
        {
            "applications": [serialize_application(item) for item in pagination.items],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": pagination.total,
                "pages": pagination.pages,
            },
        },
        "企业候选人列表获取成功",
    )
