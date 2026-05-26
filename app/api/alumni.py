from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import roles_required
from app.api.responses import error, success
from app.api.serializers import serialize_alumni
from app.models import AlumniRecord


@api_bp.route("/alumni", methods=["GET"])
def list_alumni():
    keyword = (request.args.get("keyword") or "").strip()
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 12, type=int), 1), 50)
    query = AlumniRecord.query
    if keyword:
        query = query.filter(
            db.or_(
                AlumniRecord.name.contains(keyword),
                AlumniRecord.major.contains(keyword),
                AlumniRecord.company.contains(keyword),
                AlumniRecord.position.contains(keyword),
                AlumniRecord.location.contains(keyword),
            )
        )
    pagination = query.order_by(AlumniRecord.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return success(
        {
            "alumni": [serialize_alumni(record) for record in pagination.items],
            "pagination": {"page": page, "total": pagination.total, "pages": pagination.pages},
        },
        "学长去向获取成功",
    )


@api_bp.route("/alumni/<int:record_id>", methods=["GET"])
def alumni_detail(record_id):
    record = AlumniRecord.query.get_or_404(record_id)
    return success({"alumni": serialize_alumni(record)}, "学长去向详情获取成功")


@api_bp.route("/alumni", methods=["POST"])
@roles_required("admin")
def create_alumni():
    data = request.get_json(silent=True) or {}
    if not (data.get("name") or "").strip() or not (data.get("company") or "").strip():
        return error("姓名和公司为必填项", 400)
    record = AlumniRecord()
    _fill_record(record, data)
    db.session.add(record)
    db.session.commit()
    return success({"alumni": serialize_alumni(record)}, "学长去向添加成功", 201)


@api_bp.route("/alumni/<int:record_id>", methods=["PUT"])
@roles_required("admin")
def update_alumni(record_id):
    record = AlumniRecord.query.get_or_404(record_id)
    _fill_record(record, request.get_json(silent=True) or {}, partial=True)
    db.session.commit()
    return success({"alumni": serialize_alumni(record)}, "学长去向更新成功")


@api_bp.route("/alumni/<int:record_id>", methods=["DELETE"])
@roles_required("admin")
def delete_alumni(record_id):
    record = AlumniRecord.query.get_or_404(record_id)
    db.session.delete(record)
    db.session.commit()
    return success({"id": record_id}, "学长去向已删除")


def _fill_record(record, data, partial=False):
    fields = [
        "name",
        "student_id",
        "major",
        "graduation_year",
        "company",
        "position",
        "location",
        "salary_range",
        "description",
    ]
    for field in fields:
        if field in data or not partial:
            setattr(record, field, (data.get(field) or "").strip() or None)
