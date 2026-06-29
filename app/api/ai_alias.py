from flask import Blueprint, jsonify, request

from app.api.auth_utils import current_api_user, roles_required
from app.api.responses import error, success
from app.services import deepseek_config_service as deepseek


api_alias_bp = Blueprint("api_alias", __name__, url_prefix="/api")


@api_alias_bp.get("/admin/ai/deepseek")
@roles_required("admin")
def get_deepseek_admin_state_alias():
    return success(deepseek.admin_snapshot())


@api_alias_bp.post("/admin/ai/deepseek/config")
@roles_required("admin")
def save_deepseek_config_alias():
    try:
        config = deepseek.save_config(request.get_json() or {})
    except (TypeError, ValueError) as exc:
        return error(str(exc), 400)
    return success({"config": config}, "DeepSeek 配置已保存")


@api_alias_bp.post("/admin/ai/deepseek/test")
@roles_required("admin")
def test_deepseek_connection_alias():
    payload = request.get_json() or {}
    result = deepseek.test_connection(payload.get("testMessage"), current_api_user())
    return success(result, "DeepSeek 连接测试完成")


@api_alias_bp.patch("/admin/ai/deepseek/features/<scene_key>")
@roles_required("admin")
def update_deepseek_feature_alias(scene_key):
    try:
        feature = deepseek.update_feature(scene_key, request.get_json() or {})
    except ValueError as exc:
        return error(str(exc), 404)
    return success({"feature": feature}, "场景能力配置已更新")


@api_alias_bp.patch("/admin/ai/deepseek/quotas/<role>")
@roles_required("admin")
def update_deepseek_quota_alias(role):
    try:
        quota = deepseek.update_quota(role, request.get_json() or {})
    except ValueError as exc:
        return error(str(exc), 400)
    return success({"quota": quota}, "额度配置已更新")


@api_alias_bp.post("/ai/deepseek/chat")
@roles_required("student", "company", "admin")
def deepseek_chat_alias():
    result, status = deepseek.call_scene_chat(request.get_json() or {}, current_api_user())
    return jsonify(result), status
