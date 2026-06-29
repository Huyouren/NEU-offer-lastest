from flask import request

from app.api import api_bp
from app.api.auth_utils import current_api_user, roles_required
from app.api.responses import error, success
from app.services import deepseek_config_service as deepseek


def load_ai_config(include_secret=False):
    """Compatibility helper used by older AI service code."""
    state = deepseek.load_state()
    config = deepseek.public_config(state)
    if include_secret:
        secret_config = deepseek._config_with_secret(state)
        return {
            "provider": "DeepSeek",
            "api_base": secret_config["baseUrl"],
            "model": secret_config["model"],
            "api_key": secret_config["apiKey"],
            "max_tokens": secret_config["maxTokens"],
            "temperature": secret_config["temperature"],
        }
    return {
        "provider": "DeepSeek",
        "api_base": config["baseUrl"],
        "model": config["model"],
        "api_key": config["maskedApiKey"],
        "has_api_key": config["hasApiKey"],
        "max_tokens": config["maxTokens"],
        "temperature": config["temperature"],
        "updated_at": config["updatedAt"],
    }


@api_bp.get("/admin/ai-config")
@roles_required("admin")
def get_ai_config():
    """Legacy endpoint kept for the existing Angular service."""
    return success({"config": load_ai_config(include_secret=False)})


@api_bp.post("/admin/ai-config")
@roles_required("admin")
def update_ai_config():
    payload = request.get_json() or {}
    try:
        config = deepseek.save_config(
            {
                "apiKey": payload.get("api_key") or payload.get("apiKey"),
                "baseUrl": payload.get("api_base") or payload.get("baseUrl"),
                "model": payload.get("model"),
                "maxTokens": payload.get("max_tokens") or payload.get("maxTokens"),
                "temperature": payload.get("temperature"),
            }
        )
    except (TypeError, ValueError) as exc:
        return error(str(exc), 400)
    return success({"config": load_ai_config(include_secret=False), "deepseek": config}, "DeepSeek 配置已保存")


@api_bp.get("/admin/ai/deepseek")
@roles_required("admin")
def get_deepseek_admin_state():
    return success(deepseek.admin_snapshot())


@api_bp.post("/admin/ai/deepseek/config")
@roles_required("admin")
def save_deepseek_config():
    payload = request.get_json() or {}
    try:
        config = deepseek.save_config(payload)
    except (TypeError, ValueError) as exc:
        return error(str(exc), 400)
    return success({"config": config}, "DeepSeek 配置已保存")


@api_bp.post("/admin/ai/deepseek/test")
@roles_required("admin")
def test_deepseek_connection():
    payload = request.get_json() or {}
    result = deepseek.test_connection(payload.get("testMessage"), current_api_user())
    return success(result, "DeepSeek 连接测试完成")


@api_bp.patch("/admin/ai/deepseek/features/<scene_key>")
@roles_required("admin")
def update_deepseek_feature(scene_key):
    payload = request.get_json() or {}
    try:
        feature = deepseek.update_feature(scene_key, payload)
    except ValueError as exc:
        return error(str(exc), 404)
    return success({"feature": feature}, "场景能力配置已更新")


@api_bp.patch("/admin/ai/deepseek/quotas/<role>")
@roles_required("admin")
def update_deepseek_quota(role):
    payload = request.get_json() or {}
    try:
        quota = deepseek.update_quota(role, payload)
    except ValueError as exc:
        return error(str(exc), 400)
    return success({"quota": quota}, "额度配置已更新")
