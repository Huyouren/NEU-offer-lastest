from flask import Blueprint

api_bp = Blueprint("api", __name__, url_prefix="/api/v1")

from app.api import admin, ai, alumni, applications, auth, company, dashboard, jobs, points, posts  # noqa: E402,F401
