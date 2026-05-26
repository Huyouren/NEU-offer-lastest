import base64
import hashlib
import hmac
import json
from datetime import datetime, timedelta
from functools import wraps

from flask import current_app, g, request

from app.models import User
from app.api.responses import error


def _b64encode(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64decode(raw):
    padding = "=" * (-len(raw) % 4)
    return base64.urlsafe_b64decode((raw + padding).encode("ascii"))


def _sign(message, secret):
    digest = hmac.new(secret.encode("utf-8"), message.encode("ascii"), hashlib.sha256).digest()
    return _b64encode(digest)


def create_token(user, expires_hours=24):
    header = {"alg": "HS256", "typ": "JWT"}
    now = datetime.utcnow()
    payload = {
        "sub": str(user.id),
        "username": user.username,
        "role": user.role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=expires_hours)).timestamp()),
    }
    encoded_header = _b64encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    encoded_payload = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{encoded_header}.{encoded_payload}"
    signature = _sign(signing_input, current_app.config["SECRET_KEY"])
    return f"{signing_input}.{signature}"


def decode_token(token):
    try:
        encoded_header, encoded_payload, signature = token.split(".")
    except ValueError:
        return None

    signing_input = f"{encoded_header}.{encoded_payload}"
    expected = _sign(signing_input, current_app.config["SECRET_KEY"])
    if not hmac.compare_digest(signature, expected):
        return None

    try:
        payload = json.loads(_b64decode(encoded_payload).decode("utf-8"))
    except (ValueError, json.JSONDecodeError):
        return None

    if int(payload.get("exp", 0)) < int(datetime.utcnow().timestamp()):
        return None
    return payload


def get_token_from_request():
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def current_api_user():
    if hasattr(g, "api_user"):
        return g.api_user
    token = get_token_from_request()
    if not token:
        g.api_user = None
        return None
    payload = decode_token(token)
    if not payload:
        g.api_user = None
        return None
    user = User.query.get(int(payload["sub"]))
    g.api_user = user
    return user


def token_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = current_api_user()
        if not user:
            return error("请先登录", 401)
        return fn(*args, **kwargs)

    return wrapper


def roles_required(*roles):
    def decorator(fn):
        @wraps(fn)
        @token_required
        def wrapper(*args, **kwargs):
            user = current_api_user()
            if user.role not in roles:
                return error("权限不足", 403)
            return fn(*args, **kwargs)

        return wrapper

    return decorator
