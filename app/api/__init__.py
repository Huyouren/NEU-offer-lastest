from flask import Blueprint

api_bp = Blueprint("api", __name__, url_prefix="/api/v1")

from app.api import alumni, applications, auth, dashboard, jobs, posts  # noqa: E402,F401
