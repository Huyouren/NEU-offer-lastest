from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import current_api_user, roles_required, token_required
from app.api.responses import error, success
from app.api.serializers import serialize_application, serialize_job
from app.models import Application, Job


def _job_query():
    keyword = (request.args.get("keyword") or "").strip()
    job_type = (request.args.get("type") or "").strip()
    location = (request.args.get("location") or "").strip()
    query = Job.query

    if request.args.get("include_closed") != "1":
        query = query.filter(Job.status == "active")
    if keyword:
        query = query.filter(
            db.or_(
                Job.title.contains(keyword),
                Job.company_name.contains(keyword),
                Job.description.contains(keyword),
            )
        )
    if job_type:
        query = query.filter(Job.job_type == job_type)
    if location:
        query = query.filter(Job.location.contains(location))
    return query.order_by(Job.created_at.desc())


@api_bp.route("/jobs", methods=["GET"])
def list_jobs():
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 12, type=int), 1), 50)
    pagination = _job_query().paginate(page=page, per_page=per_page, error_out=False)
    return success(
        {
            "jobs": [serialize_job(job) for job in pagination.items],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": pagination.total,
                "pages": pagination.pages,
            },
        },
        "岗位列表获取成功",
    )


@api_bp.route("/jobs/mine", methods=["GET"])
@roles_required("company", "admin")
def my_jobs():
    user = current_api_user()
    page = max(request.args.get("page", 1, type=int), 1)
    pagination = (
        Job.query.filter_by(publisher_id=user.id)
        .order_by(Job.created_at.desc())
        .paginate(page=page, per_page=10, error_out=False)
    )
    return success(
        {
            "jobs": [serialize_job(job) for job in pagination.items],
            "pagination": {"page": page, "total": pagination.total, "pages": pagination.pages},
        },
        "我的岗位获取成功",
    )


@api_bp.route("/jobs/<int:job_id>", methods=["GET"])
def job_detail(job_id):
    job = Job.query.get_or_404(job_id)
    user = current_api_user()
    has_applied = False
    if user:
        has_applied = Application.query.filter_by(job_id=job.id, user_id=user.id).first() is not None
    similar = (
        Job.query.filter(
            Job.id != job.id,
            Job.status == "active",
            db.or_(Job.company_name == job.company_name, Job.location == job.location),
        )
        .limit(4)
        .all()
    )
    return success(
        {
            "job": serialize_job(job),
            "has_applied": has_applied,
            "similar_jobs": [serialize_job(item) for item in similar],
        },
        "岗位详情获取成功",
    )


@api_bp.route("/jobs", methods=["POST"])
@roles_required("company", "admin")
def create_job():
    user = current_api_user()
    data = request.get_json(silent=True) or {}
    required = ["title", "job_type", "location", "description"]
    missing = [field for field in required if not (data.get(field) or "").strip()]
    if missing:
        return error("请填写所有必填项", 400, {"missing": missing})

    job = Job(
        title=data["title"].strip(),
        company_name=(data.get("company_name") or user.company_name or user.username).strip(),
        job_type=data["job_type"].strip(),
        location=data["location"].strip(),
        salary_range=(data.get("salary_range") or "").strip(),
        description=data["description"].strip(),
        requirements=(data.get("requirements") or "").strip(),
        status=data.get("status") or "active",
        publisher_id=user.id,
    )
    db.session.add(job)
    db.session.commit()
    return success({"job": serialize_job(job)}, "岗位发布成功", 201)


@api_bp.route("/jobs/<int:job_id>", methods=["PUT"])
@token_required
def update_job(job_id):
    user = current_api_user()
    job = Job.query.get_or_404(job_id)
    if job.publisher_id != user.id and user.role != "admin":
        return error("无权编辑此岗位", 403)

    data = request.get_json(silent=True) or {}
    for field in ["title", "company_name", "job_type", "location", "salary_range", "description", "requirements", "status"]:
        if field in data:
            setattr(job, field, (data.get(field) or "").strip())
    db.session.commit()
    return success({"job": serialize_job(job)}, "岗位更新成功")


@api_bp.route("/jobs/<int:job_id>", methods=["DELETE"])
@token_required
def delete_job(job_id):
    user = current_api_user()
    job = Job.query.get_or_404(job_id)
    if job.publisher_id != user.id and user.role != "admin":
        return error("无权删除此岗位", 403)
    db.session.delete(job)
    db.session.commit()
    return success({"id": job_id}, "岗位已删除")


@api_bp.route("/jobs/<int:job_id>/apply", methods=["POST"])
@roles_required("student")
def apply_job(job_id):
    user = current_api_user()
    job = Job.query.get_or_404(job_id)
    if job.status != "active":
        return error("该岗位已关闭，无法投递", 400)
    if Application.query.filter_by(job_id=job.id, user_id=user.id).first():
        return error("你已投递该岗位，无需重复提交", 400)

    data = request.get_json(silent=True) or {}
    application = Application(
        job_id=job.id,
        user_id=user.id,
        status="submitted",
        cover_letter=(data.get("cover_letter") or "").strip(),
    )
    db.session.add(application)
    db.session.commit()
    return success({"application": serialize_application(application)}, "投递成功", 201)
