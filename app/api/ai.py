from flask import jsonify, request

from app.api import api_bp
from app.api.auth_utils import current_api_user, roles_required
from app.api.responses import error, success
from app.services import deepseek_config_service as deepseek


@api_bp.get("/ai/status")
@roles_required("student", "company", "admin")
def ai_status():
    return success(deepseek.get_status())


@api_bp.post("/ai/deepseek/chat")
@roles_required("student", "company", "admin")
def deepseek_chat():
    result, status = deepseek.call_scene_chat(request.get_json() or {}, current_api_user())
    return jsonify(result), status


@api_bp.post("/ai/chat")
@roles_required("student", "company", "admin")
def ai_chat():
    user = current_api_user()
    payload = request.get_json() or {}
    prompt = (payload.get("prompt") or "").strip()
    scene = (payload.get("scene") or "student_assistant").strip()
    context = (payload.get("context") or "").strip()

    if not prompt:
        return error("请输入 AI 请求内容", 400)

    scene_key = {
        "career": "student_assistant",
        "student_assistant": "student_assistant",
        "alumni_referral": "student_alumni_message",
        "candidate-screening": "company_resume_screening",
        "resume-summary": "company_resume_screening",
        "resume_optimize": "student_resume_optimize",
    }.get(scene, scene)
    result, status = deepseek.call_scene_chat(
        {
            "sceneKey": scene_key,
            "clientType": user.role,
            "userId": str(user.id),
            "messages": [{"role": "user", "content": prompt}],
            "payload": {"message": prompt, "context": context},
        },
        user,
    )
    if not result.get("success"):
        return error(result.get("message") or result.get("errorCode") or "AI 调用失败", status, result)
    return success(
        {
            "answer": result.get("content"),
            "content": result.get("content"),
            "usage": result.get("usage"),
            "latencyMs": result.get("latencyMs"),
            "requestId": result.get("requestId"),
        }
    )


@api_bp.post("/ai/resume/generate")
@roles_required("student", "admin")
def ai_generate_resume():
    user = current_api_user()
    payload = request.get_json() or {}
    prompt = (payload.get("prompt") or "请生成一份完整中文简历").strip()
    context = (payload.get("context") or "").strip()

    if not context:
        return error("请提供简历基础信息", 400)

    result, status = deepseek.call_scene_chat(
        {
            "sceneKey": "student_resume_optimize",
            "clientType": "student",
            "userId": str(user.id),
            "messages": [{"role": "user", "content": prompt}],
            "payload": {
                "message": prompt,
                "targetPosition": "校招岗位",
                "resumeText": context,
            },
        },
        user,
    )
    if not result.get("success"):
        return error(result.get("message") or result.get("errorCode") or "AI 简历生成失败", status, result)
    return success(
        {
            "answer": result.get("content"),
            "content": result.get("content"),
            "usage": result.get("usage"),
            "latencyMs": result.get("latencyMs"),
            "requestId": result.get("requestId"),
        }
    )
