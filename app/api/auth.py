from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import create_token, current_api_user, token_required
from app.api.responses import error, success
from app.api.serializers import serialize_user
from app.models import PointsAccount, Resume, User, UserBalance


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

    user = User(username=username, email=email, role=role, is_verified=False)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    db.session.add(PointsAccount(user_id=user.id, balance=0, total_earned=0, total_spent=0, login_streak=0))
    db.session.add(UserBalance(user_id=user.id, balance=0, total_recharged=0, total_spent=0, vip_level=0))
    if role == "student":
        db.session.add(Resume(user_id=user.id))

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
    return success(
        {"user": serialize_user(user), "token": token, "points_reward": {"awarded": False, "points": 0}},
        "登录成功",
    )


@api_bp.route("/auth/me", methods=["GET"])
@token_required
def me():
    return success({"user": serialize_user(current_api_user())}, "已登录")
