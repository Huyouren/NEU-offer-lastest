from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import create_token, current_api_user, token_required
from app.api.responses import error, success
from app.api.serializers import serialize_user
from app.models import User


@api_bp.route("/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()
    password = data.get("password") or ""
    role = data.get("role") or "student"

    if role not in {"student", "company"}:
        return error("角色只能是 student 或 company", 400)
    if len(username) < 3:
        return error("用户名至少 3 个字符", 400)
    if "@" not in email:
        return error("邮箱格式不正确", 400)
    if len(password) < 6:
        return error("密码至少 6 位", 400)
    if User.query.filter_by(username=username).first():
        return error("用户名已存在", 400)
    if User.query.filter_by(email=email).first():
        return error("邮箱已被注册", 400)

    user = User(username=username, email=email, role=role)
    user.set_password(password)
    if role == "student":
        user.real_name = data.get("real_name")
        user.student_id = data.get("student_id")
        user.major = data.get("major")
        user.grade = data.get("grade")
        user.is_verified = True
    else:
        user.company_name = data.get("company_name")
        user.company_description = data.get("company_description")
        user.is_verified = False

    db.session.add(user)
    db.session.commit()
    token = create_token(user)
    return success({"user": serialize_user(user), "token": token}, "注册成功", 201)


@api_bp.route("/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    user = User.query.filter_by(username=username).first()

    if not user or not user.check_password(password):
        return error("用户名或密码错误", 401)

    token = create_token(user)
    return success({"user": serialize_user(user), "token": token}, "登录成功")


@api_bp.route("/auth/me", methods=["GET"])
@token_required
def me():
    return success({"user": serialize_user(current_api_user())}, "已登录")
