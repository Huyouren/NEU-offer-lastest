import base64
import copy
import hashlib
import json
import os
import time
import uuid
from datetime import datetime, date

import requests
from flask import current_app


DEEPSEEK_BASE_URL = "https://api.deepseek.com"
DEEPSEEK_DEFAULT_MODEL = "deepseek-v4-flash"
DEEPSEEK_PRO_MODEL = "deepseek-v4-pro"
CONFIG_FILE = "deepseek_ai_config.json"

SCENE_LABELS = {
    "student_assistant": ("小优助手", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "student_resume_optimize": ("简历优化", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "student_job_recommendation": ("岗位推荐", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "student_mock_interview": ("模拟面试", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "student_alumni_message": ("校友沟通话术", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "student_mood_advice": ("解忧小铺情绪建议", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "student_resource_recommendation": ("资源库推荐", "学生端", "student", DEEPSEEK_DEFAULT_MODEL, 20),
    "company_resume_screening": ("AI 简历筛选", "企业端", "company", DEEPSEEK_DEFAULT_MODEL, 100),
    "company_job_score": ("岗位吸引力诊断", "企业端", "company", DEEPSEEK_DEFAULT_MODEL, 100),
    "company_candidate_matching": ("候选人匹配", "企业端", "company", DEEPSEEK_DEFAULT_MODEL, 100),
    "company_invite_message": ("邀约话术生成", "企业端", "company", DEEPSEEK_DEFAULT_MODEL, 100),
    "company_recruitment_analytics": ("招聘数据分析", "企业端", "company", DEEPSEEK_PRO_MODEL, 100),
    "company_cadre_recommendation": ("学生干部人才推荐", "企业端", "company", DEEPSEEK_DEFAULT_MODEL, 100),
    "company_alumni_matching": ("校友内推匹配", "企业端", "company", DEEPSEEK_DEFAULT_MODEL, 100),
    "admin_content_review": ("内容审核", "管理员端", "admin", DEEPSEEK_DEFAULT_MODEL, 200),
    "admin_job_risk_check": ("岗位风险识别", "管理员端", "admin", DEEPSEEK_PRO_MODEL, 200),
    "admin_company_audit_assist": ("企业资质审核辅助", "管理员端", "admin", DEEPSEEK_PRO_MODEL, 200),
    "admin_risk_summary": ("风控摘要生成", "管理员端", "admin", DEEPSEEK_PRO_MODEL, 200),
}

DEFAULT_PROMPTS = {
    "student_assistant": {
        "templateName": "小优助手",
        "systemPrompt": "你是 NeuOffer 校园招聘平台的智能求职助手，请用中文给学生提供简洁、具体、可执行的建议。",
        "userPromptTemplate": "{{message}}",
        "outputFormat": "markdown",
    },
    "student_resume_optimize": {
        "templateName": "学生端简历优化",
        "systemPrompt": "你是 NeuOffer 校园招聘平台的简历优化助手，请基于学生目标岗位优化简历表达，语言专业、真实、不过度夸大。",
        "userPromptTemplate": "目标岗位：{{targetPosition}}\n原始经历：{{resumeText}}\n请输出优化后的简历表述，并给出修改理由。",
        "outputFormat": "markdown",
    },
    "student_job_recommendation": {
        "templateName": "岗位推荐",
        "systemPrompt": "你是 NeuOffer 岗位推荐助手，请结合学生画像、目标城市和技能栈推荐适合的校招岗位。",
        "userPromptTemplate": "学生画像：{{studentProfile}}\n目标岗位：{{targetPosition}}\n偏好：{{preference}}\n请给出推荐方向和理由。",
        "outputFormat": "markdown",
    },
    "student_mock_interview": {
        "templateName": "模拟面试",
        "systemPrompt": "你是 NeuOffer 模拟面试官，请围绕目标岗位生成面试问题、回答要点和追问方向。",
        "userPromptTemplate": "目标岗位：{{targetPosition}}\n候选人背景：{{studentProfile}}\n请生成一轮模拟面试。",
        "outputFormat": "markdown",
    },
    "company_resume_screening": {
        "templateName": "企业 AI 简历筛选",
        "systemPrompt": "你是 NeuOffer 企业端简历筛选助手，请基于岗位要求分析候选人的匹配亮点、风险点和面试追问。",
        "userPromptTemplate": "岗位描述：{{jobDescription}}\n候选人简历：{{resumeText}}\n请输出筛选摘要。",
        "outputFormat": "markdown",
    },
    "company_job_score": {
        "templateName": "岗位吸引力诊断",
        "systemPrompt": "你是 NeuOffer 岗位运营顾问，请诊断 JD 的完整度、吸引力、合规风险和优化方向。",
        "userPromptTemplate": "岗位标题：{{jobTitle}}\n岗位描述：{{jobDescription}}\n薪资福利：{{benefits}}\n请给出诊断。",
        "outputFormat": "markdown",
    },
    "company_candidate_matching": {
        "templateName": "候选人匹配",
        "systemPrompt": "你是 NeuOffer 候选人匹配助手，请根据岗位和候选人画像给出匹配度、证据和下一步建议。",
        "userPromptTemplate": "岗位：{{jobDescription}}\n候选人：{{candidateProfile}}\n请进行匹配分析。",
        "outputFormat": "markdown",
    },
    "company_invite_message": {
        "templateName": "邀约话术生成",
        "systemPrompt": "你是 NeuOffer 企业招聘沟通助手，请生成真诚、清晰、不过度承诺的候选人邀约话术。",
        "userPromptTemplate": "岗位：{{jobTitle}}\n候选人亮点：{{candidateHighlights}}\n邀约渠道：{{channel}}\n请生成话术。",
        "outputFormat": "markdown",
    },
    "company_recruitment_analytics": {
        "templateName": "招聘数据分析",
        "systemPrompt": "你是 NeuOffer 招聘数据分析助手，请基于数据识别瓶颈、趋势和可执行动作。",
        "userPromptTemplate": "招聘数据：{{analyticsData}}\n业务目标：{{goal}}\n请输出分析。",
        "outputFormat": "markdown",
    },
    "admin_content_review": {
        "templateName": "内容审核",
        "systemPrompt": "你是 NeuOffer 平台内容审核助手，请识别违规、广告、诈骗、歧视和敏感风险，只提供审核建议。",
        "userPromptTemplate": "内容标题：{{contentTitle}}\n内容正文：{{contentBody}}\n举报原因：{{reportReason}}\n请给出风险等级和处理建议。",
        "outputFormat": "markdown",
    },
}

ROLE_QUOTA_DEFAULTS = {
    "student": {"role": "student", "roleName": "学生", "dailyLimit": 20, "monthlyLimit": 420, "maxTokens": 2048},
    "company": {"role": "company", "roleName": "企业", "dailyLimit": 100, "monthlyLimit": 3000, "maxTokens": 3072},
    "admin": {"role": "admin", "roleName": "管理员", "dailyLimit": 200, "monthlyLimit": 6000, "maxTokens": 4096},
}

ERROR_MESSAGES = {
    "FEATURE_DISABLED": "该智能功能暂未开放，请联系平台管理员。",
    "QUOTA_EXCEEDED": "今日 AI 使用次数已达上限，请明日再试。",
    "MODEL_UNAVAILABLE": "模型不可用，请联系平台管理员。",
    "INVALID_API_KEY": "API Key 无效或余额不足",
    "DEEPSEEK_ERROR": "DeepSeek 接口返回错误",
    "TIMEOUT": "请求超时",
    "SAFETY_BLOCKED": "安全策略拦截",
    "UNKNOWN_ERROR": "未知错误",
}


def _utc_now():
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def _today_key():
    return date.today().isoformat()


def _month_key():
    return date.today().strftime("%Y-%m")


def _state_path():
    os.makedirs(current_app.instance_path, exist_ok=True)
    return os.path.join(current_app.instance_path, CONFIG_FILE)


def _secret_stream(length):
    secret = current_app.config.get("SECRET_KEY") or "neuoffer-dev-secret"
    digest = hashlib.sha256(secret.encode("utf-8")).digest()
    stream = bytearray()
    while len(stream) < length:
        stream.extend(digest)
        digest = hashlib.sha256(digest).digest()
    return bytes(stream[:length])


def _encrypt_secret(value):
    raw = (value or "").encode("utf-8")
    if not raw:
        return ""
    encrypted = bytes(char ^ key for char, key in zip(raw, _secret_stream(len(raw))))
    return base64.urlsafe_b64encode(encrypted).decode("ascii")


def _decrypt_secret(value):
    if not value:
        return ""
    try:
        raw = base64.urlsafe_b64decode(value.encode("ascii"))
        decrypted = bytes(char ^ key for char, key in zip(raw, _secret_stream(len(raw))))
        return decrypted.decode("utf-8")
    except Exception:
        return ""


def mask_api_key(api_key):
    key = (api_key or "").strip()
    if len(key) < 8:
        return ""
    return f"{key[:3]}****{key[-4:]}" if key.startswith("sk-") else f"{key[:4]}****{key[-4:]}"


def _env_int(name, default):
    try:
        return int(os.getenv(name) or current_app.config.get(name) or default)
    except (TypeError, ValueError):
        return default


def _env_float(name, default):
    try:
        return float(os.getenv(name) or current_app.config.get(name) or default)
    except (TypeError, ValueError):
        return default


def _base_config():
    api_key = os.getenv("DEEPSEEK_API_KEY") or current_app.config.get("DEEPSEEK_API_KEY", "")
    return {
        "provider": "DeepSeek",
        "apiKeyEncrypted": _encrypt_secret(api_key),
        "baseUrl": os.getenv("DEEPSEEK_BASE_URL")
        or current_app.config.get("DEEPSEEK_BASE_URL")
        or current_app.config.get("DEEPSEEK_API_BASE")
        or DEEPSEEK_BASE_URL,
        "defaultModel": os.getenv("DEEPSEEK_DEFAULT_MODEL")
        or current_app.config.get("DEEPSEEK_DEFAULT_MODEL")
        or current_app.config.get("DEEPSEEK_MODEL")
        or DEEPSEEK_DEFAULT_MODEL,
        "proModel": os.getenv("DEEPSEEK_PRO_MODEL") or current_app.config.get("DEEPSEEK_PRO_MODEL") or DEEPSEEK_PRO_MODEL,
        "model": os.getenv("DEEPSEEK_DEFAULT_MODEL")
        or current_app.config.get("DEEPSEEK_DEFAULT_MODEL")
        or current_app.config.get("DEEPSEEK_MODEL")
        or DEEPSEEK_DEFAULT_MODEL,
        "thinkingEnabled": False,
        "maxTokens": _env_int("DEEPSEEK_MAX_TOKENS", 2048),
        "temperature": _env_float("DEEPSEEK_TEMPERATURE", 0.7),
        "timeoutMs": _env_int("DEEPSEEK_TIMEOUT_MS", 30000),
        "maxRetry": _env_int("DEEPSEEK_MAX_RETRY", 1),
        "connectionStatus": "未测试",
        "lastTestedAt": "",
        "lastLatencyMs": None,
        "lastError": "",
        "updatedAt": "",
    }


def _default_features():
    features = []
    for scene_key, (name, endpoint, client_type, model, quota) in SCENE_LABELS.items():
        features.append(
            {
                "sceneKey": scene_key,
                "name": name,
                "endpoint": endpoint,
                "clientType": client_type,
                "enabled": True,
                "model": model,
                "dailyQuota": quota,
                "recordLog": True,
                "safetyReview": True,
                "description": f"{endpoint} · {name} DeepSeek 场景能力",
            }
        )
    return features


def _default_prompts():
    prompts = []
    for scene_key, prompt in DEFAULT_PROMPTS.items():
        _, endpoint, _, _, _ = SCENE_LABELS.get(scene_key, ("", "全平台", "", DEEPSEEK_DEFAULT_MODEL, 20))
        prompts.append(
            {
                "sceneKey": scene_key,
                "templateName": prompt["templateName"],
                "endpoint": endpoint,
                "systemPrompt": prompt["systemPrompt"],
                "userPromptTemplate": prompt["userPromptTemplate"],
                "outputFormat": prompt["outputFormat"],
                "version": 1,
                "status": "published",
                "updatedAt": _utc_now(),
            }
        )
    return prompts


def _default_state():
    return {
        "config": _base_config(),
        "features": _default_features(),
        "prompts": _default_prompts(),
        "quotas": copy.deepcopy(ROLE_QUOTA_DEFAULTS),
        "quotaUsage": {},
        "logs": [],
    }


def _merge_state(saved):
    state = _default_state()
    if not isinstance(saved, dict):
        return state
    for key in ("config", "quotas", "quotaUsage"):
        if isinstance(saved.get(key), dict):
            state[key].update(saved[key])
    for key in ("features", "prompts", "logs"):
        if isinstance(saved.get(key), list):
            state[key] = saved[key]
    return state


def load_state():
    path = _state_path()
    if not os.path.exists(path):
        state = _default_state()
        save_state(state)
        return state
    try:
        with open(path, "r", encoding="utf-8") as fp:
            return _merge_state(json.load(fp))
    except (OSError, json.JSONDecodeError):
        current_app.logger.warning("DeepSeek state is unreadable; rebuilding defaults.")
        state = _default_state()
        save_state(state)
        return state


def save_state(state):
    path = _state_path()
    with open(path, "w", encoding="utf-8") as fp:
        json.dump(state, fp, ensure_ascii=False, indent=2)


def _config_with_secret(state):
    config = dict(state.get("config") or {})
    saved_key = _decrypt_secret(config.get("apiKeyEncrypted"))
    env_key = os.getenv("DEEPSEEK_API_KEY") or current_app.config.get("DEEPSEEK_API_KEY", "")
    config["apiKey"] = saved_key or env_key or ""
    config["baseUrl"] = (config.get("baseUrl") or DEEPSEEK_BASE_URL).rstrip("/")
    config["defaultModel"] = config.get("defaultModel") or DEEPSEEK_DEFAULT_MODEL
    config["proModel"] = config.get("proModel") or DEEPSEEK_PRO_MODEL
    config["model"] = config.get("model") or config["defaultModel"]
    config["timeoutMs"] = int(config.get("timeoutMs") or 30000)
    config["maxRetry"] = int(config.get("maxRetry") or 1)
    config["maxTokens"] = int(config.get("maxTokens") or 2048)
    config["temperature"] = float(config.get("temperature") if config.get("temperature") is not None else 0.7)
    return config


def public_config(state=None):
    state = state or load_state()
    config = _config_with_secret(state)
    return {
        "provider": "DeepSeek",
        "baseUrl": config["baseUrl"],
        "defaultModel": config["defaultModel"],
        "proModel": config["proModel"],
        "model": config["model"],
        "maskedApiKey": mask_api_key(config.get("apiKey")),
        "hasApiKey": bool(config.get("apiKey")),
        "thinkingEnabled": bool(config.get("thinkingEnabled")),
        "maxTokens": config["maxTokens"],
        "temperature": config["temperature"],
        "timeoutMs": config["timeoutMs"],
        "maxRetry": config["maxRetry"],
        "connectionStatus": config.get("connectionStatus") or "未测试",
        "lastTestedAt": config.get("lastTestedAt") or "",
        "lastLatencyMs": config.get("lastLatencyMs"),
        "lastError": config.get("lastError") or "",
        "updatedAt": config.get("updatedAt") or "",
    }


def get_status():
    state = load_state()
    config = public_config(state)
    stats = compute_stats(state)
    return {
        "provider": "DeepSeek",
        "api_base": config["baseUrl"],
        "model": config["model"],
        "has_api_key": config["hasApiKey"],
        "connection_status": config["connectionStatus"],
        "stats": stats,
    }


def admin_snapshot():
    state = load_state()
    return {
        "config": public_config(state),
        "features": state.get("features", []),
        "prompts": state.get("prompts", []),
        "quotas": list((state.get("quotas") or {}).values()),
        "logs": list(reversed(state.get("logs", [])[-100:])),
        "stats": compute_stats(state),
    }


def save_config(payload):
    payload = payload or {}
    state = load_state()
    config = state["config"]
    api_key = (payload.get("apiKey") or payload.get("api_key") or "").strip()
    if api_key:
        config["apiKeyEncrypted"] = _encrypt_secret(api_key)
    if not _config_with_secret(state).get("apiKey"):
        raise ValueError("API Key 不能为空")

    model = (payload.get("model") or payload.get("defaultModel") or config.get("model") or DEEPSEEK_DEFAULT_MODEL).strip()
    if model not in (DEEPSEEK_DEFAULT_MODEL, DEEPSEEK_PRO_MODEL):
        raise ValueError("默认模型只能选择 deepseek-v4-flash 或 deepseek-v4-pro")

    temperature = float(payload.get("temperature", config.get("temperature", 0.7)))
    max_tokens = int(payload.get("maxTokens", config.get("maxTokens", 2048)))
    timeout_ms = int(payload.get("timeoutMs", config.get("timeoutMs", 30000)))
    max_retry = int(payload.get("maxRetry", config.get("maxRetry", 1)))
    if temperature < 0 or temperature > 2:
        raise ValueError("Temperature 必须在 0 到 2 之间")
    if max_tokens <= 0:
        raise ValueError("最大输出 Token 必须为正数")
    if timeout_ms <= 0:
        raise ValueError("超时时间必须为正数")
    if max_retry < 0:
        raise ValueError("失败重试次数不能为负数")

    config.update(
        {
            "provider": "DeepSeek",
            "baseUrl": (payload.get("baseUrl") or DEEPSEEK_BASE_URL).strip().rstrip("/"),
            "defaultModel": payload.get("defaultModel") or DEEPSEEK_DEFAULT_MODEL,
            "proModel": payload.get("proModel") or DEEPSEEK_PRO_MODEL,
            "model": model,
            "thinkingEnabled": bool(payload.get("thinkingEnabled", config.get("thinkingEnabled", False))),
            "maxTokens": max_tokens,
            "temperature": temperature,
            "timeoutMs": timeout_ms,
            "maxRetry": max_retry,
            "updatedAt": _utc_now(),
        }
    )
    save_state(state)
    return public_config(state)


def _feature_by_scene(state, scene_key):
    features = state.get("features") or []
    return next((item for item in features if item.get("sceneKey") == scene_key), None)


def _prompt_by_scene(state, scene_key):
    prompts = state.get("prompts") or []
    return next((item for item in prompts if item.get("sceneKey") == scene_key and item.get("status") == "published"), None)


def _render_template(template, payload, fallback_message):
    values = {key: "" if value is None else str(value) for key, value in (payload or {}).items()}
    values.setdefault("message", fallback_message or "")
    result = template or fallback_message or ""
    for key, value in values.items():
        result = result.replace("{{" + key + "}}", value)
    return result


def _status_from_error_code(error_code):
    if error_code == "SAFETY_BLOCKED":
        return "blocked"
    if error_code:
        return "failed"
    return "success"


def _record_log(state, *, request_id, scene_key, client_type, user, model, usage, latency_ms, status, error_code=None, error_message=None, safety_hit=False):
    usage = usage or {}
    feature = _feature_by_scene(state, scene_key) or {}
    now = _utc_now()
    log = {
        "id": f"log_{uuid.uuid4().hex[:10]}",
        "requestId": request_id,
        "sceneKey": scene_key,
        "sceneName": feature.get("name") or SCENE_LABELS.get(scene_key, (scene_key, "", "", "", 0))[0],
        "clientType": client_type,
        "userId": str(getattr(user, "id", "") or "anonymous"),
        "username": getattr(user, "username", "") or "anonymous",
        "userRole": getattr(user, "role", client_type) or client_type,
        "model": model,
        "inputTokens": int(usage.get("prompt_tokens") or 0),
        "outputTokens": int(usage.get("completion_tokens") or 0),
        "totalTokens": int(usage.get("total_tokens") or 0),
        "latencyMs": int(latency_ms or 0),
        "status": status,
        "errorCode": error_code,
        "errorMessage": error_message,
        "safetyHit": bool(safety_hit),
        "createdAt": now,
    }
    state.setdefault("logs", []).append(log)
    state["logs"] = state["logs"][-300:]
    return log


def compute_stats(state=None):
    state = state or load_state()
    logs = state.get("logs") or []
    today = _today_key()
    month = _month_key()
    today_logs = [log for log in logs if (log.get("createdAt") or "").startswith(today)]
    month_logs = [log for log in logs if (log.get("createdAt") or "").startswith(month)]
    completed = [log for log in logs if log.get("status") in ("success", "failed")]
    successes = [log for log in completed if log.get("status") == "success"]
    latencies = [int(log.get("latencyMs") or 0) for log in successes if int(log.get("latencyMs") or 0) > 0]
    failed_count = len([log for log in logs if log.get("status") == "failed"])
    safety_count = len([log for log in logs if log.get("safetyHit") or log.get("status") == "blocked"])
    success_rate = round((len(successes) / len(completed) * 100), 1) if completed else 0
    return {
        "todayCalls": len(today_logs),
        "monthlyTokens": sum(int(log.get("totalTokens") or 0) for log in month_logs),
        "avgLatencyMs": round(sum(latencies) / len(latencies)) if latencies else 0,
        "successRate": success_rate,
        "failedCount": failed_count,
        "safetyBlocks": safety_count,
    }


def _call_deepseek_api(config, messages, model=None, max_tokens=None):
    api_key = (config.get("apiKey") or "").strip()
    if not api_key:
        return {
            "ok": False,
            "errorCode": "INVALID_API_KEY",
            "errorMessage": "请先在管理员端配置 DeepSeek API Key",
            "latencyMs": 0,
        }

    body = {
        "model": model or config.get("model") or DEEPSEEK_DEFAULT_MODEL,
        "messages": messages,
        "thinking": {"type": "enabled" if config.get("thinkingEnabled") else "disabled"},
        "stream": False,
        "temperature": config.get("temperature", 0.7),
        "max_tokens": max_tokens or config.get("maxTokens", 2048),
    }
    headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"}
    url = f"{config.get('baseUrl', DEEPSEEK_BASE_URL).rstrip('/')}/chat/completions"
    timeout = max(1, int(config.get("timeoutMs") or 30000) / 1000)
    max_retry = max(0, int(config.get("maxRetry") or 0))
    last_error = None

    for attempt in range(max_retry + 1):
        started = time.perf_counter()
        try:
            response = requests.post(url, headers=headers, json=body, timeout=timeout)
            latency_ms = round((time.perf_counter() - started) * 1000)
            data = response.json() if response.text else {}
            if response.ok:
                content = (((data.get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
                return {
                    "ok": True,
                    "content": content,
                    "usage": data.get("usage") or {},
                    "latencyMs": latency_ms,
                    "model": data.get("model") or body["model"],
                }
            message = (data.get("error") or {}).get("message") or response.text or "DeepSeek request failed"
            code = "INVALID_API_KEY" if response.status_code in (401, 403) else "DEEPSEEK_ERROR"
            last_error = {"errorCode": code, "errorMessage": message, "latencyMs": latency_ms}
        except requests.exceptions.Timeout:
            last_error = {"errorCode": "TIMEOUT", "errorMessage": ERROR_MESSAGES["TIMEOUT"], "latencyMs": round((time.perf_counter() - started) * 1000)}
        except requests.exceptions.RequestException as exc:
            last_error = {"errorCode": "DEEPSEEK_ERROR", "errorMessage": str(exc), "latencyMs": round((time.perf_counter() - started) * 1000)}
        if attempt < max_retry:
            time.sleep(0.2)
    return {"ok": False, **(last_error or {"errorCode": "UNKNOWN_ERROR", "errorMessage": ERROR_MESSAGES["UNKNOWN_ERROR"], "latencyMs": 0})}


def test_connection(test_message=None, user=None):
    state = load_state()
    config = _config_with_secret(state)
    message = (test_message or "你好，请用一句话介绍 NeuOffer。").strip()
    request_id = f"ai_req_{uuid.uuid4().hex[:10]}"
    messages = [
        {"role": "system", "content": "你是 NeuOffer 校园招聘平台的智能助手。"},
        {"role": "user", "content": message},
    ]
    result = _call_deepseek_api(config, messages, model=config.get("defaultModel"), max_tokens=512)
    status = "success" if result.get("ok") else "failed"
    state["config"]["connectionStatus"] = "连接成功" if result.get("ok") else "连接失败"
    state["config"]["lastTestedAt"] = _utc_now()
    state["config"]["lastLatencyMs"] = result.get("latencyMs") or 0
    state["config"]["lastError"] = "" if result.get("ok") else result.get("errorMessage", "")
    _record_log(
        state,
        request_id=request_id,
        scene_key="admin_content_review",
        client_type="admin",
        user=user,
        model=result.get("model") or config.get("defaultModel"),
        usage=result.get("usage") or {},
        latency_ms=result.get("latencyMs") or 0,
        status=status,
        error_code=None if result.get("ok") else result.get("errorCode"),
        error_message=None if result.get("ok") else result.get("errorMessage"),
    )
    save_state(state)
    if result.get("ok"):
        return {
            "success": True,
            "provider": "DeepSeek",
            "model": result.get("model") or config.get("defaultModel"),
            "latencyMs": result.get("latencyMs"),
            "message": "连接成功",
            "content": result.get("content"),
            "usage": result.get("usage") or {},
        }
    return {
        "success": False,
        "provider": "DeepSeek",
        "model": config.get("defaultModel"),
        "message": "连接失败",
        "errorCode": result.get("errorCode"),
        "errorMessage": result.get("errorMessage"),
        "latencyMs": result.get("latencyMs") or 0,
    }


def _safety_hit(feature, messages):
    if not feature.get("safetyReview", True):
        return False
    text = "\n".join((message.get("content") or "") for message in messages).lower()
    blocked_words = ["泄露密码", "盗号", "api key", "apikey", "违法交易"]
    return any(word in text for word in blocked_words)


def _usage_key(user, role):
    return f"{getattr(user, 'id', 'anonymous')}:{role}:{_today_key()}"


def _check_quota(state, user, feature):
    role = getattr(user, "role", feature.get("clientType") or "student") or "student"
    role_quota = (state.get("quotas") or {}).get(role) or ROLE_QUOTA_DEFAULTS.get(role) or ROLE_QUOTA_DEFAULTS["student"]
    scene_limit = int(feature.get("dailyQuota") or role_quota.get("dailyLimit") or 20)
    daily_limit = min(scene_limit, int(role_quota.get("dailyLimit") or scene_limit))
    key = _usage_key(user, role)
    usage = state.setdefault("quotaUsage", {}).setdefault(key, {"dailyUsedCount": 0, "tokenUsed": 0, "date": _today_key()})
    if int(usage.get("dailyUsedCount") or 0) >= daily_limit:
        return False, daily_limit, usage
    return True, daily_limit, usage


def _update_quota_usage(state, user, total_tokens):
    role = getattr(user, "role", "student") or "student"
    key = _usage_key(user, role)
    usage = state.setdefault("quotaUsage", {}).setdefault(key, {"dailyUsedCount": 0, "tokenUsed": 0, "date": _today_key()})
    usage["dailyUsedCount"] = int(usage.get("dailyUsedCount") or 0) + 1
    usage["tokenUsed"] = int(usage.get("tokenUsed") or 0) + int(total_tokens or 0)


def call_scene_chat(payload, user):
    payload = payload or {}
    scene_key = (payload.get("sceneKey") or payload.get("scene") or "student_assistant").strip()
    scene_aliases = {
        "career": "student_assistant",
        "alumni_referral": "student_alumni_message",
        "candidate-screening": "company_resume_screening",
        "resume-summary": "company_resume_screening",
        "resume_optimize": "student_resume_optimize",
    }
    scene_key = scene_aliases.get(scene_key, scene_key)
    state = load_state()
    feature = _feature_by_scene(state, scene_key)
    if not feature:
        return {"success": False, "errorCode": "MODEL_UNAVAILABLE", "message": "未找到该 AI 场景配置。"}, 400
    if not feature.get("enabled", True):
        return {"success": False, "errorCode": "FEATURE_DISABLED", "message": ERROR_MESSAGES["FEATURE_DISABLED"]}, 403

    config = _config_with_secret(state)
    ok_quota, _, usage_state = _check_quota(state, user, feature)
    if not ok_quota:
        request_id = f"ai_req_{uuid.uuid4().hex[:10]}"
        _record_log(
            state,
            request_id=request_id,
            scene_key=scene_key,
            client_type=payload.get("clientType") or feature.get("clientType"),
            user=user,
            model=feature.get("model") or config.get("model"),
            usage={},
            latency_ms=0,
            status="failed",
            error_code="QUOTA_EXCEEDED",
            error_message=ERROR_MESSAGES["QUOTA_EXCEEDED"],
        )
        save_state(state)
        return {"success": False, "errorCode": "QUOTA_EXCEEDED", "message": ERROR_MESSAGES["QUOTA_EXCEEDED"]}, 429

    raw_messages = payload.get("messages") or []
    if isinstance(raw_messages, str):
        raw_messages = [{"role": "user", "content": raw_messages}]
    prompt = _prompt_by_scene(state, scene_key)
    first_user_message = ""
    for message in raw_messages:
        if message.get("role") == "user":
            first_user_message = message.get("content") or ""
            break
    rendered_user = _render_template((prompt or {}).get("userPromptTemplate"), payload.get("payload") or {}, first_user_message)
    messages = [
        {"role": "system", "content": (prompt or {}).get("systemPrompt") or "你是 NeuOffer 校园招聘平台的智能助手。"},
        {"role": "user", "content": rendered_user or first_user_message},
    ]
    for message in raw_messages:
        if message.get("role") != "user":
            messages.append(message)
    if _safety_hit(feature, messages):
        request_id = f"ai_req_{uuid.uuid4().hex[:10]}"
        _record_log(
            state,
            request_id=request_id,
            scene_key=scene_key,
            client_type=payload.get("clientType") or feature.get("clientType"),
            user=user,
            model=feature.get("model") or config.get("model"),
            usage={},
            latency_ms=0,
            status="blocked",
            error_code="SAFETY_BLOCKED",
            error_message=ERROR_MESSAGES["SAFETY_BLOCKED"],
            safety_hit=True,
        )
        save_state(state)
        return {"success": False, "errorCode": "SAFETY_BLOCKED", "message": ERROR_MESSAGES["SAFETY_BLOCKED"]}, 403

    request_id = f"ai_req_{uuid.uuid4().hex[:10]}"
    model = feature.get("model") or config.get("model") or DEEPSEEK_DEFAULT_MODEL
    result = _call_deepseek_api(config, messages, model=model, max_tokens=min(config.get("maxTokens", 2048), int(usage_state.get("maxTokens", config.get("maxTokens", 2048)) or config.get("maxTokens", 2048))))
    if result.get("ok"):
        usage = result.get("usage") or {}
        _update_quota_usage(state, user, usage.get("total_tokens") or 0)
        _record_log(
            state,
            request_id=request_id,
            scene_key=scene_key,
            client_type=payload.get("clientType") or feature.get("clientType"),
            user=user,
            model=result.get("model") or model,
            usage=usage,
            latency_ms=result.get("latencyMs") or 0,
            status="success",
        )
        save_state(state)
        return {
            "success": True,
            "sceneKey": scene_key,
            "model": result.get("model") or model,
            "content": result.get("content"),
            "usage": usage,
            "latencyMs": result.get("latencyMs"),
            "requestId": request_id,
        }, 200

    _record_log(
        state,
        request_id=request_id,
        scene_key=scene_key,
        client_type=payload.get("clientType") or feature.get("clientType"),
        user=user,
        model=model,
        usage={},
        latency_ms=result.get("latencyMs") or 0,
        status="failed",
        error_code=result.get("errorCode"),
        error_message=result.get("errorMessage"),
    )
    save_state(state)
    error_code = result.get("errorCode") or "UNKNOWN_ERROR"
    return {"success": False, "errorCode": error_code, "message": result.get("errorMessage") or ERROR_MESSAGES.get(error_code)}, 502


def update_feature(scene_key, payload):
    state = load_state()
    feature = _feature_by_scene(state, scene_key)
    if not feature:
        raise ValueError("未找到该场景能力")
    for field in ("enabled", "model", "dailyQuota", "recordLog", "safetyReview"):
        if field in payload:
            feature[field] = payload[field]
    save_state(state)
    return feature


def update_quota(role, payload):
    state = load_state()
    quotas = state.setdefault("quotas", copy.deepcopy(ROLE_QUOTA_DEFAULTS))
    quota = quotas.setdefault(role, copy.deepcopy(ROLE_QUOTA_DEFAULTS.get(role, {"role": role, "roleName": role})))
    for source, target in (("dailyLimit", "dailyLimit"), ("monthlyLimit", "monthlyLimit"), ("maxTokens", "maxTokens")):
        if source in payload:
            value = int(payload[source])
            if value <= 0:
                raise ValueError("额度必须为正数")
            quota[target] = value
    save_state(state)
    return quota
