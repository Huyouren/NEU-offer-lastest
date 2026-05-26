from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import current_api_user, roles_required, token_required
from app.api.responses import error, success
from app.api.serializers import serialize_application
from app.models import Application, Job


@api_bp.route("/applications/me", methods=["GET"])
@roles_required("student")
def my_applications():
    user = current_api_user()
    applications = (
        Application.query.filter_by(user_id=user.id)
        .order_by(Application.created_at.desc())
        .all()
    )
    return success({"applications": [serialize_application(item) for item in applications]}, "我的投递获取成功")


@api_bp.route("/jobs/<int:job_id>/applications", methods=["GET"])
@token_required
def job_applications(job_id):
    user = current_api_user()
    job = Job.query.get_or_404(job_id)
    if job.publisher_id != user.id and user.role != "admin":
        return error("无权查看该岗位投递", 403)

    applications = (
        Application.query.filter_by(job_id=job.id)
        .order_by(Application.created_at.desc())
        .all()
    )
    return success({"applications": [serialize_application(item) for item in applications]}, "岗位投递获取成功")


@api_bp.route("/applications/<int:application_id>/status", methods=["PATCH"])
@token_required
def update_application_status(application_id):
    user = current_api_user()
    application = Application.query.get_or_404(application_id)
    if application.job.publisher_id != user.id and user.role != "admin":
        return error("无权更新该投递状态", 403)

    status = (request.get_json(silent=True) or {}).get("status")
    allowed = {"pending", "submitted", "viewed", "interview", "accepted", "rejected"}
    if status not in allowed:
        return error("投递状态无效", 400)

    application.status = status
    db.session.commit()
    return success({"application": serialize_application(application)}, "投递状态已更新")
