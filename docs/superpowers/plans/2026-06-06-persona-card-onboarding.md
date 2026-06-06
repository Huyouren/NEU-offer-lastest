# Persona Card Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a skippable persona card onboarding flow that captures student and company preferences, stores them on users, and uses the resulting tags to personalize jobs, posts, alumni, and AI entry points.

**Architecture:** Add focused persona utilities and API endpoints in Flask, persist compact JSON on `users`, and expose recommendation payloads through existing dashboard/jobs/posts APIs. Add Angular persona models/services plus a standalone onboarding page, then route login/register flows through it for non-admin users whose persona is incomplete.

**Tech Stack:** Flask 3, Flask-SQLAlchemy, SQLite, custom JWT auth, Angular 21 standalone components, Angular Router, HttpClient, reactive/template forms.

---

## File Map

- Create `app/persona_options.py`: single source of truth for student/company card steps, labels, tag mapping, completion scoring, and recommendation helpers.
- Modify `app/models.py`: add persona columns to `User`.
- Modify `app/__init__.py`: ensure existing SQLite databases receive new nullable persona columns after `db.create_all()`.
- Modify `app/api/serializers.py`: include persona fields in `serialize_user()`.
- Create `app/api/persona.py`: implement persona options, current persona, save, and skip endpoints.
- Modify `app/api/__init__.py`: import `persona`.
- Modify `app/api/auth.py`: keep registration defaults explicit and return serialized persona fields.
- Modify `app/api/jobs.py`: add optional personalized sorting for logged-in users and match metadata in serialized jobs.
- Modify `app/api/posts.py`: add optional personalized sorting for logged-in users and match metadata in serialized posts.
- Modify `app/api/dashboard.py`: add persona prompt state, recommended jobs/posts/alumni/AI tools.
- Modify `tests/test_api_contract.py`: add API contract coverage for persona storage, skip, admin bypass, and dashboard recommendations.
- Create `frontend/src/app/models/persona.model.ts`: card option and payload interfaces.
- Modify `frontend/src/app/models/user.model.ts`: add persona fields.
- Modify `frontend/src/app/models/job.model.ts`, `post.model.ts`, `dashboard.model.ts`: add optional match/recommendation fields.
- Create `frontend/src/app/services/persona.service.ts`: API wrapper for persona endpoints.
- Modify `frontend/src/app/services/auth.service.ts`: add `needsPersonaOnboarding()` and `redirectAfterAuth()` helpers.
- Create `frontend/src/app/pages/persona-onboarding.page.ts`: standalone onboarding UI.
- Modify `frontend/src/app/app.routes.ts`: register `/onboarding/persona`.
- Modify `frontend/src/app/pages/register.page.ts` and `login.page.ts`: route after auth through persona logic.
- Modify `frontend/src/app/pages/dashboard.page.ts`: show persona prompt, recommended content, and AI tools.
- Modify `frontend/src/app/pages/jobs.page.ts` and `posts.page.ts`: surface match hints when backend returns them.
- Modify `frontend/src/app/pages/my-work.page.ts`: add edit persona entry.

## Task 1: Backend Persona Storage and API

**Files:**
- Create: `app/persona_options.py`
- Create: `app/api/persona.py`
- Modify: `app/models.py`
- Modify: `app/__init__.py`
- Modify: `app/api/__init__.py`
- Modify: `app/api/auth.py`
- Modify: `app/api/serializers.py`
- Test: `tests/test_api_contract.py`

- [ ] **Step 1: Add failing persona API contract tests**

Append these tests to `ApiContractTestCase` in `tests/test_api_contract.py`:

```python
    def test_persona_options_save_skip_and_me_for_student(self):
        headers = self.auth_headers("student")

        options = self.client.get("/api/v1/persona/options", headers=headers)
        self.assertEqual(options.status_code, 200)
        option_payload = options.get_json()["data"]
        self.assertEqual(option_payload["role"], "student")
        self.assertGreaterEqual(len(option_payload["steps"]), 4)
        self.assertEqual(option_payload["steps"][0]["key"], "stage")

        initial = self.client.get("/api/v1/persona/me", headers=headers)
        self.assertEqual(initial.status_code, 200)
        self.assertFalse(initial.get_json()["data"]["persona_completed"])
        self.assertEqual(initial.get_json()["data"]["completion"], 0)

        skipped = self.client.post("/api/v1/persona/skip", headers=headers)
        self.assertEqual(skipped.status_code, 200)
        self.assertFalse(skipped.get_json()["data"]["persona_completed"])
        self.assertIsNotNone(skipped.get_json()["data"]["persona_skipped_at"])

        saved = self.client.put(
            "/api/v1/persona/me",
            json={
                "profile": {
                    "stage": ["internship"],
                    "direction": ["backend", "ai"],
                    "location": ["beijing_shanghai"],
                    "content": ["jobs", "interview", "ai_interview"],
                }
            },
            headers=headers,
        )
        self.assertEqual(saved.status_code, 200, saved.get_json())
        data = saved.get_json()["data"]
        self.assertTrue(data["persona_completed"])
        self.assertEqual(data["completion"], 100)
        self.assertIn("direction:backend", data["persona_tags"])
        self.assertIn("content:ai_interview", data["persona_tags"])

        me = self.client.get("/api/v1/auth/me", headers=headers)
        self.assertTrue(me.get_json()["data"]["user"]["persona_completed"])
        self.assertIn("stage:internship", me.get_json()["data"]["user"]["persona_tags"])

    def test_admin_persona_is_treated_as_complete(self):
        headers = self.auth_headers("admin", "admin123")

        response = self.client.get("/api/v1/persona/me", headers=headers)

        self.assertEqual(response.status_code, 200)
        data = response.get_json()["data"]
        self.assertTrue(data["persona_completed"])
        self.assertEqual(data["completion"], 100)
        self.assertEqual(data["steps"], [])
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```powershell
python -m unittest tests.test_api_contract.ApiContractTestCase.test_persona_options_save_skip_and_me_for_student tests.test_api_contract.ApiContractTestCase.test_admin_persona_is_treated_as_complete -v
```

Expected: both tests fail with `404` for `/api/v1/persona/...`.

- [ ] **Step 3: Add persona columns to `User`**

In `app/models.py`, add these fields after `is_verified`:

```python
    # 个性化画像字段
    persona_completed = db.Column(db.Boolean, default=False, nullable=False)
    persona_skipped_at = db.Column(db.DateTime, nullable=True)
    persona_role = db.Column(db.String(20), nullable=True)
    persona_tags = db.Column(db.Text, nullable=True)
    persona_profile = db.Column(db.Text, nullable=True)
    persona_updated_at = db.Column(db.DateTime, nullable=True)
```

- [ ] **Step 4: Ensure existing SQLite databases receive new columns**

In `app/__init__.py`, import `text` and add helper functions above `create_app()`:

```python
from sqlalchemy import text


def _sqlite_column_exists(table_name, column_name):
    rows = db.session.execute(text(f"PRAGMA table_info({table_name})")).fetchall()
    return any(row[1] == column_name for row in rows)


def _ensure_user_persona_columns():
    if db.engine.dialect.name != "sqlite":
        return
    additions = [
        ("persona_completed", "BOOLEAN NOT NULL DEFAULT 0"),
        ("persona_skipped_at", "DATETIME"),
        ("persona_role", "VARCHAR(20)"),
        ("persona_tags", "TEXT"),
        ("persona_profile", "TEXT"),
        ("persona_updated_at", "DATETIME"),
    ]
    for column_name, column_type in additions:
        if not _sqlite_column_exists("users", column_name):
            db.session.execute(text(f"ALTER TABLE users ADD COLUMN {column_name} {column_type}"))
    db.session.commit()
```

Then inside the existing app context, after `db.create_all()`:

```python
        _ensure_user_persona_columns()
```

- [ ] **Step 5: Create persona option and serialization helpers**

Create `app/persona_options.py`:

```python
import json
from datetime import datetime


STUDENT_STEPS = [
    {
        "key": "stage",
        "title": "你现在处在哪个求职阶段？",
        "description": "用于判断优先推荐实习、校招、行业认知还是求职准备内容。",
        "options": [
            {"value": "internship", "title": "寻找暑期实习", "hint": "推荐实习岗位和实习面经", "tags": ["stage:internship", "job_type:internship"]},
            {"value": "campus", "title": "准备秋招/春招", "hint": "推荐校招岗位和 Offer 对比", "tags": ["stage:campus", "job_type:fulltime"]},
            {"value": "postgraduate", "title": "考研/保研后的求职", "hint": "推荐时间线和补强内容", "tags": ["stage:postgraduate"]},
            {"value": "explore", "title": "了解行业和岗位", "hint": "推荐职业规划和学长路径", "tags": ["stage:explore", "content:career"]},
        ],
    },
    {
        "key": "direction",
        "title": "你更关注哪些岗位方向？",
        "description": "可多选，NeuOffer 会据此调整岗位、帖子和 AI 入口。",
        "options": [
            {"value": "frontend", "title": "前端开发", "hint": "Angular / Vue / React", "tags": ["direction:frontend", "skill:frontend"]},
            {"value": "backend", "title": "后端开发", "hint": "Java / Python / Flask", "tags": ["direction:backend", "skill:backend"]},
            {"value": "ai", "title": "算法 / AI", "hint": "机器学习、算法岗", "tags": ["direction:ai", "skill:ai"]},
            {"value": "data", "title": "数据分析", "hint": "BI、SQL、数据产品", "tags": ["direction:data", "skill:data"]},
            {"value": "product", "title": "产品 / 运营", "hint": "产品经理、用户运营", "tags": ["direction:product"]},
            {"value": "qa_security", "title": "测试 / 安全", "hint": "测试开发、安全工程", "tags": ["direction:qa_security"]},
        ],
    },
    {
        "key": "location",
        "title": "你倾向的城市或工作方式？",
        "description": "用于岗位地点和学长去向匹配。",
        "options": [
            {"value": "northeast", "title": "沈阳 / 东北", "hint": "本地和东北机会", "tags": ["location:northeast", "city:沈阳"]},
            {"value": "beijing_shanghai", "title": "北京 / 上海", "hint": "一线城市机会", "tags": ["location:beijing_shanghai", "city:北京", "city:上海"]},
            {"value": "shenzhen_guangzhou", "title": "深圳 / 广州", "hint": "大湾区机会", "tags": ["location:shenzhen_guangzhou", "city:深圳", "city:广州"]},
            {"value": "hangzhou_nanjing", "title": "杭州 / 南京", "hint": "互联网和制造业机会", "tags": ["location:hangzhou_nanjing", "city:杭州", "city:南京"]},
            {"value": "remote", "title": "远程 / 混合", "hint": "关注灵活办公", "tags": ["location:remote", "work_mode:remote"]},
            {"value": "relocate", "title": "可接受异地", "hint": "扩大推荐范围", "tags": ["location:relocate"]},
        ],
    },
    {
        "key": "content",
        "title": "你最想看到哪些内容？",
        "description": "用于社区、学长去向和 AI 工具入口排序。",
        "options": [
            {"value": "jobs", "title": "岗位机会", "hint": "岗位和企业动态", "tags": ["content:jobs"]},
            {"value": "interview", "title": "面试经验", "hint": "复盘、题目、流程", "tags": ["content:interview", "post:interview"]},
            {"value": "resume", "title": "简历优化", "hint": "项目表达和简历诊断", "tags": ["content:resume", "post:resume"]},
            {"value": "offer", "title": "Offer 对比", "hint": "薪资、城市、发展", "tags": ["content:offer", "post:offer"]},
            {"value": "alumni", "title": "学长去向", "hint": "校友路径和公司参考", "tags": ["content:alumni"]},
            {"value": "ai_interview", "title": "AI 模拟面试", "hint": "练习回答和追问", "tags": ["content:ai_interview"]},
        ],
    },
]


COMPANY_STEPS = [
    {
        "key": "hiring_direction",
        "title": "企业当前招聘方向？",
        "description": "用于企业工作台提示和招聘运营建议。",
        "options": [
            {"value": "engineering", "title": "技术研发", "hint": "前后端、客户端、架构", "tags": ["company_direction:engineering"]},
            {"value": "algorithm_data", "title": "算法 / 数据", "hint": "算法、数据分析、BI", "tags": ["company_direction:algorithm_data"]},
            {"value": "product_ops", "title": "产品运营", "hint": "产品、增长、内容运营", "tags": ["company_direction:product_ops"]},
            {"value": "market_sales", "title": "市场销售", "hint": "商务、市场、销售", "tags": ["company_direction:market_sales"]},
            {"value": "functional", "title": "职能支持", "hint": "HR、财务、行政", "tags": ["company_direction:functional"]},
        ],
    },
    {
        "key": "student_target",
        "title": "更希望触达哪类学生？",
        "description": "用于刻画招聘对象。",
        "options": [
            {"value": "intern", "title": "实习生", "hint": "短期实习和暑期项目", "tags": ["student_target:intern"]},
            {"value": "graduate", "title": "应届毕业生", "hint": "校招全职", "tags": ["student_target:graduate"]},
            {"value": "project", "title": "有项目经验", "hint": "项目实战更重要", "tags": ["student_target:project"]},
            {"value": "competition", "title": "有竞赛经历", "hint": "竞赛和科研亮点", "tags": ["student_target:competition"]},
            {"value": "long_term", "title": "可长期培养", "hint": "成长潜力优先", "tags": ["student_target:long_term"]},
        ],
    },
    {
        "key": "work_mode",
        "title": "主要用工方式？",
        "description": "用于发布岗位和管理提示。",
        "options": [
            {"value": "fulltime", "title": "全职", "hint": "正式岗位", "tags": ["company_job_type:fulltime"]},
            {"value": "internship", "title": "实习", "hint": "实习岗位", "tags": ["company_job_type:internship"]},
            {"value": "remote", "title": "远程 / 混合", "hint": "灵活办公", "tags": ["company_work_mode:remote"]},
            {"value": "local", "title": "本地办公", "hint": "线下办公优先", "tags": ["company_work_mode:local"]},
            {"value": "conversion", "title": "可转正", "hint": "实习转正路径", "tags": ["company_work_mode:conversion"]},
        ],
    },
    {
        "key": "company_content",
        "title": "企业更关注哪些平台能力？",
        "description": "用于企业侧入口排序。",
        "options": [
            {"value": "post_jobs", "title": "发布岗位", "hint": "快速发布和维护岗位", "tags": ["company_content:post_jobs"]},
            {"value": "manage_applications", "title": "管理投递", "hint": "查看候选人进度", "tags": ["company_content:manage_applications"]},
            {"value": "student_preferences", "title": "了解学生偏好", "hint": "洞察求职关注点", "tags": ["company_content:student_preferences"]},
            {"value": "alumni_data", "title": "校友去向数据", "hint": "参考目标公司和地区", "tags": ["company_content:alumni_data"]},
            {"value": "recruiting_advice", "title": "招聘运营建议", "hint": "优化岗位表达", "tags": ["company_content:recruiting_advice"]},
        ],
    },
]


AI_TOOLS = [
    {"key": "resume", "title": "简历优化", "description": "把项目经历改写成更适合投递的表达", "route": "/ai/resume-optimizer", "tags": ["content:resume", "post:resume"]},
    {"key": "interview", "title": "AI 模拟面试", "description": "根据岗位方向生成追问和回答建议", "route": "/ai/interview-coach", "tags": ["content:interview", "content:ai_interview"]},
    {"key": "matcher", "title": "岗位匹配", "description": "根据画像和简历方向解释适配岗位", "route": "/ai/job-matcher", "tags": ["content:jobs", "stage:explore"]},
    {"key": "career", "title": "职业规划", "description": "梳理城市、方向和准备路径", "route": "/ai/career-advisor", "tags": ["content:career", "content:alumni"]},
]


def persona_steps_for_role(role):
    if role == "student":
        return STUDENT_STEPS
    if role == "company":
        return COMPANY_STEPS
    return []


def parse_json(raw, fallback):
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except (TypeError, ValueError):
        return fallback


def selected_tags(role, profile):
    tags = []
    for step in persona_steps_for_role(role):
        selected_values = set(profile.get(step["key"], []))
        for option in step["options"]:
            if option["value"] in selected_values:
                tags.extend(option.get("tags", []))
    return sorted(set(tags))


def completion_for(role, profile):
    steps = persona_steps_for_role(role)
    if not steps:
        return 100
    answered = sum(1 for step in steps if profile.get(step["key"]))
    return round((answered / len(steps)) * 100)


def summarize_profile(role, profile):
    labels = []
    for step in persona_steps_for_role(role):
        selected_values = set(profile.get(step["key"], []))
        for option in step["options"]:
            if option["value"] in selected_values:
                labels.append(option["title"])
    return labels[:5]


def apply_persona(user, profile):
    role = user.role if user.role in {"student", "company"} else None
    normalized = {step["key"]: list(dict.fromkeys(profile.get(step["key"], []))) for step in persona_steps_for_role(role)}
    tags = selected_tags(role, normalized)
    completion = completion_for(role, normalized)
    user.persona_role = role
    user.persona_profile = json.dumps({"selections": normalized, "summary": summarize_profile(role, normalized)}, ensure_ascii=False)
    user.persona_tags = json.dumps(tags, ensure_ascii=False)
    user.persona_completed = completion == 100
    user.persona_updated_at = datetime.utcnow()
    return {"profile": normalized, "tags": tags, "completion": completion}


def persona_payload(user):
    if user.role == "admin":
        return {
            "role": "admin",
            "steps": [],
            "persona_completed": True,
            "persona_skipped_at": None,
            "persona_tags": [],
            "persona_profile": {"selections": {}, "summary": []},
            "completion": 100,
        }
    profile = parse_json(user.persona_profile, {"selections": {}, "summary": []})
    tags = parse_json(user.persona_tags, [])
    selections = profile.get("selections", {}) if isinstance(profile, dict) else {}
    return {
        "role": user.role,
        "steps": persona_steps_for_role(user.role),
        "persona_completed": bool(user.persona_completed),
        "persona_skipped_at": user.persona_skipped_at.strftime("%Y-%m-%d %H:%M:%S") if user.persona_skipped_at else None,
        "persona_tags": tags,
        "persona_profile": profile,
        "completion": 100 if user.persona_completed else completion_for(user.role, selections),
    }


def user_tags(user):
    if not user:
        return []
    return parse_json(user.persona_tags, [])


def text_score(text, tags):
    haystack = (text or "").lower()
    score = 0
    reasons = []
    mapping = {
        "direction:frontend": ["前端", "angular", "vue", "react", "javascript", "typescript"],
        "direction:backend": ["后端", "java", "python", "flask", "spring", "服务端"],
        "direction:ai": ["算法", "ai", "机器学习", "深度学习", "模型"],
        "direction:data": ["数据", "sql", "bi", "分析"],
        "direction:product": ["产品", "运营", "增长"],
        "direction:qa_security": ["测试", "安全"],
        "city:沈阳": ["沈阳"],
        "city:北京": ["北京"],
        "city:上海": ["上海"],
        "city:深圳": ["深圳"],
        "city:广州": ["广州"],
        "city:杭州": ["杭州"],
        "city:南京": ["南京"],
    }
    for tag in tags:
        for word in mapping.get(tag, []):
            if word.lower() in haystack:
                score += 12
                reasons.append(word)
                break
    return score, reasons[:3]


def score_job(job, tags):
    text = " ".join([job.title or "", job.company_name or "", job.job_type or "", job.location or "", job.description or "", job.requirements or ""])
    score, reasons = text_score(text, tags)
    if "job_type:internship" in tags and job.job_type == "internship":
        score += 16
        reasons.append("实习阶段匹配")
    if "job_type:fulltime" in tags and job.job_type == "fulltime":
        score += 16
        reasons.append("校招阶段匹配")
    return score, reasons[:3]


def score_post(post, tags):
    category_tags = {
        "interview": "post:interview",
        "resume": "post:resume",
        "offer": "post:offer",
    }
    text = " ".join([post.title or "", post.content or "", post.tags or "", post.category or ""])
    score, reasons = text_score(text, tags)
    if category_tags.get(post.category) in tags:
        score += 18
        reasons.append("内容偏好匹配")
    return score, reasons[:3]


def score_alumni(alumni, tags):
    text = " ".join([alumni.major or "", alumni.company or "", alumni.position or "", alumni.location or "", alumni.description or ""])
    score, reasons = text_score(text, tags)
    if "content:alumni" in tags:
        score += 10
        reasons.append("关注学长去向")
    return score, reasons[:3]


def ranked_ai_tools(tags):
    scored = []
    for tool in AI_TOOLS:
        score = sum(15 for tag in tool["tags"] if tag in tags)
        scored.append(({**tool, "match_score": min(99, 60 + score)}, score))
    return [tool for tool, _score in sorted(scored, key=lambda item: item[1], reverse=True)]
```

- [ ] **Step 6: Serialize persona fields**

In `app/api/serializers.py`, import `parse_json`:

```python
from app.persona_options import parse_json
```

Add these keys to `serialize_user(user)`:

```python
        "persona_completed": bool(user.persona_completed),
        "persona_skipped_at": iso(user.persona_skipped_at),
        "persona_role": user.persona_role,
        "persona_tags": parse_json(user.persona_tags, []),
        "persona_profile": parse_json(user.persona_profile, {"selections": {}, "summary": []}),
        "persona_updated_at": iso(user.persona_updated_at),
```

- [ ] **Step 7: Add persona API endpoints**

Create `app/api/persona.py`:

```python
from datetime import datetime

from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import current_api_user, token_required
from app.api.responses import error, success
from app.persona_options import apply_persona, persona_payload, persona_steps_for_role


@api_bp.route("/persona/options", methods=["GET"])
@token_required
def persona_options():
    user = current_api_user()
    return success({"role": user.role, "steps": persona_steps_for_role(user.role)}, "画像选项获取成功")


@api_bp.route("/persona/me", methods=["GET"])
@token_required
def persona_me():
    return success(persona_payload(current_api_user()), "画像获取成功")


@api_bp.route("/persona/me", methods=["PUT"])
@token_required
def save_persona():
    user = current_api_user()
    if user.role == "admin":
        return success(persona_payload(user), "管理员无需画像")
    data = request.get_json(silent=True) or {}
    profile = data.get("profile") or {}
    if not isinstance(profile, dict):
        return error("画像数据格式不正确", 400)
    apply_persona(user, profile)
    db.session.commit()
    return success(persona_payload(user), "画像保存成功")


@api_bp.route("/persona/skip", methods=["POST"])
@token_required
def skip_persona():
    user = current_api_user()
    if user.role != "admin":
        user.persona_skipped_at = datetime.utcnow()
        db.session.commit()
    return success(persona_payload(user), "已稍后完善画像")
```

- [ ] **Step 8: Register persona API module**

In `app/api/__init__.py`, change the import line to:

```python
from app.api import alumni, applications, auth, dashboard, jobs, persona, posts  # noqa: E402,F401
```

- [ ] **Step 9: Keep registration defaults explicit**

In `app/api/auth.py`, after creating `user = User(...)`, add:

```python
    user.persona_completed = False
    user.persona_role = role
```

- [ ] **Step 10: Run persona API tests**

Run:

```powershell
python -m unittest tests.test_api_contract.ApiContractTestCase.test_persona_options_save_skip_and_me_for_student tests.test_api_contract.ApiContractTestCase.test_admin_persona_is_treated_as_complete -v
```

Expected: both tests pass.

- [ ] **Step 11: Run full backend contract tests**

Run:

```powershell
python -m unittest tests.test_api_contract -v
```

Expected: all tests pass.

- [ ] **Step 12: Commit Task 1**

Run:

```powershell
git add app/persona_options.py app/models.py app/__init__.py app/api/__init__.py app/api/auth.py app/api/serializers.py app/api/persona.py tests/test_api_contract.py
git commit -m "feat: add persona profile API"
```

## Task 2: Backend Recommendation Payloads

**Files:**
- Modify: `app/api/jobs.py`
- Modify: `app/api/posts.py`
- Modify: `app/api/dashboard.py`
- Modify: `app/api/serializers.py`
- Test: `tests/test_api_contract.py`

- [ ] **Step 1: Add failing recommendation tests**

Append this test to `ApiContractTestCase`:

```python
    def test_dashboard_and_lists_include_persona_recommendations(self):
        headers = self.auth_headers("student")
        saved = self.client.put(
            "/api/v1/persona/me",
            json={
                "profile": {
                    "stage": ["campus"],
                    "direction": ["backend"],
                    "location": ["northeast"],
                    "content": ["jobs", "interview", "alumni"],
                }
            },
            headers=headers,
        )
        self.assertEqual(saved.status_code, 200)

        dashboard = self.client.get("/api/v1/dashboard/summary", headers=headers)
        self.assertEqual(dashboard.status_code, 200)
        payload = dashboard.get_json()["data"]
        self.assertIn("persona", payload)
        self.assertTrue(payload["persona"]["persona_completed"])
        self.assertGreaterEqual(len(payload["recommendations"]["jobs"]), 1)
        self.assertGreaterEqual(len(payload["recommendations"]["posts"]), 1)
        self.assertGreaterEqual(len(payload["recommendations"]["alumni"]), 1)
        self.assertGreaterEqual(len(payload["recommendations"]["ai_tools"]), 1)

        jobs = self.client.get("/api/v1/jobs", headers=headers)
        first_job = jobs.get_json()["data"]["jobs"][0]
        self.assertIn("match_score", first_job)
        self.assertIn("match_reasons", first_job)

        posts = self.client.get("/api/v1/posts", headers=headers)
        first_post = posts.get_json()["data"]["posts"][0]
        self.assertIn("match_score", first_post)
        self.assertIn("match_reasons", first_post)
```

- [ ] **Step 2: Run recommendation test to verify it fails**

Run:

```powershell
python -m unittest tests.test_api_contract.ApiContractTestCase.test_dashboard_and_lists_include_persona_recommendations -v
```

Expected: fail because `recommendations` and match fields are missing.

- [ ] **Step 3: Allow serializers to include match metadata**

In `app/api/serializers.py`, change signatures:

```python
def serialize_job(job, include_counts=True, match=None):
```

Before returning `data`, add:

```python
    if match:
        data["match_score"] = match.get("score", 0)
        data["match_reasons"] = match.get("reasons", [])
```

Change:

```python
def serialize_post(post, current_user=None, detail=False, match=None):
```

Before `return data`, add:

```python
    if match:
        data["match_score"] = match.get("score", 0)
        data["match_reasons"] = match.get("reasons", [])
```

- [ ] **Step 4: Personalize jobs list ordering**

In `app/api/jobs.py`, import helpers:

```python
from app.persona_options import score_job, user_tags
```

In `list_jobs()`, replace the jobs list construction with:

```python
    user = current_api_user()
    tags = user_tags(user)
    job_items = pagination.items
    matches = {}
    if tags:
        scored = []
        for job in job_items:
            score, reasons = score_job(job, tags)
            matches[job.id] = {"score": score, "reasons": reasons}
            scored.append((job, score))
        job_items = [job for job, _score in sorted(scored, key=lambda item: item[1], reverse=True)]
```

Then serialize:

```python
            "jobs": [serialize_job(job, match=matches.get(job.id)) for job in job_items],
```

- [ ] **Step 5: Personalize posts list ordering**

In `app/api/posts.py`, import helpers:

```python
from app.persona_options import score_post, user_tags
```

After `user = current_api_user()` in `list_posts()`, add:

```python
    post_items = pagination.items
    tags = user_tags(user)
    matches = {}
    if tags:
        scored = []
        for post in post_items:
            score, reasons = score_post(post, tags)
            matches[post.id] = {"score": score, "reasons": reasons}
            scored.append((post, score))
        post_items = [post for post, _score in sorted(scored, key=lambda item: item[1], reverse=True)]
```

Then serialize:

```python
            "posts": [serialize_post(post, current_user=user, match=matches.get(post.id)) for post in post_items],
```

- [ ] **Step 6: Add dashboard recommendations**

In `app/api/dashboard.py`, import current user, serializers, alumni, and helpers:

```python
from app.api.auth_utils import current_api_user, token_required
from app.api.serializers import serialize_alumni, serialize_job, serialize_post
from app.models import AlumniRecord, Application, Job, Post, User
from app.persona_options import persona_payload, ranked_ai_tools, score_alumni, score_job, score_post, user_tags
```

Inside `dashboard_summary()`, after locations query:

```python
    user = current_api_user()
    tags = user_tags(user)

    active_job_items = Job.query.filter_by(status="active").order_by(Job.created_at.desc()).limit(20).all()
    recommended_jobs = []
    for job in active_job_items:
        score, reasons = score_job(job, tags)
        recommended_jobs.append((job, score, reasons))
    recommended_jobs = sorted(recommended_jobs, key=lambda item: item[1], reverse=True)[:4]

    post_items = Post.query.filter_by(status="active").order_by(Post.created_at.desc()).limit(20).all()
    recommended_posts = []
    for post in post_items:
        score, reasons = score_post(post, tags)
        recommended_posts.append((post, score, reasons))
    recommended_posts = sorted(recommended_posts, key=lambda item: item[1], reverse=True)[:4]

    alumni_items = AlumniRecord.query.order_by(AlumniRecord.created_at.desc()).limit(20).all()
    recommended_alumni = []
    for alumni in alumni_items:
        score, reasons = score_alumni(alumni, tags)
        recommended_alumni.append((alumni, score, reasons))
    recommended_alumni = sorted(recommended_alumni, key=lambda item: item[1], reverse=True)[:4]
```

Add these keys to the success payload:

```python
            "persona": persona_payload(user),
            "recommendations": {
                "jobs": [
                    serialize_job(job, match={"score": score, "reasons": reasons})
                    for job, score, reasons in recommended_jobs
                ],
                "posts": [
                    serialize_post(post, current_user=user, match={"score": score, "reasons": reasons})
                    for post, score, reasons in recommended_posts
                ],
                "alumni": [
                    {**serialize_alumni(alumni), "match_score": score, "match_reasons": reasons}
                    for alumni, score, reasons in recommended_alumni
                ],
                "ai_tools": ranked_ai_tools(tags)[:4],
            },
```

- [ ] **Step 7: Run recommendation and full backend tests**

Run:

```powershell
python -m unittest tests.test_api_contract.ApiContractTestCase.test_dashboard_and_lists_include_persona_recommendations -v
python -m unittest tests.test_api_contract -v
```

Expected: all tests pass.

- [ ] **Step 8: Commit Task 2**

Run:

```powershell
git add app/api/jobs.py app/api/posts.py app/api/dashboard.py app/api/serializers.py app/persona_options.py tests/test_api_contract.py
git commit -m "feat: add persona recommendations"
```

## Task 3: Frontend Persona Onboarding Flow

**Files:**
- Create: `frontend/src/app/models/persona.model.ts`
- Create: `frontend/src/app/services/persona.service.ts`
- Create: `frontend/src/app/pages/persona-onboarding.page.ts`
- Modify: `frontend/src/app/models/user.model.ts`
- Modify: `frontend/src/app/services/auth.service.ts`
- Modify: `frontend/src/app/app.routes.ts`
- Modify: `frontend/src/app/pages/register.page.ts`
- Modify: `frontend/src/app/pages/login.page.ts`

- [ ] **Step 1: Add frontend persona models**

Create `frontend/src/app/models/persona.model.ts`:

```typescript
export interface PersonaOption {
  value: string;
  title: string;
  hint: string;
  tags: string[];
}

export interface PersonaStep {
  key: string;
  title: string;
  description: string;
  options: PersonaOption[];
}

export interface PersonaProfile {
  selections: Record<string, string[]>;
  summary: string[];
}

export interface PersonaPayload {
  role: string;
  steps: PersonaStep[];
  persona_completed: boolean;
  persona_skipped_at?: string | null;
  persona_tags: string[];
  persona_profile: PersonaProfile;
  completion: number;
}
```

- [ ] **Step 2: Add persona fields to user model**

In `frontend/src/app/models/user.model.ts`, add:

```typescript
  persona_completed?: boolean;
  persona_skipped_at?: string | null;
  persona_role?: string | null;
  persona_tags?: string[];
  persona_profile?: { selections: Record<string, string[]>; summary: string[] } | null;
  persona_updated_at?: string | null;
```

- [ ] **Step 3: Add persona service**

Create `frontend/src/app/services/persona.service.ts`:

```typescript
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';
import { PersonaPayload } from '../models/persona.model';

@Injectable({ providedIn: 'root' })
export class PersonaService {
  constructor(private readonly http: HttpClient) {}

  options(): Observable<ApiResponse<{ role: string; steps: PersonaPayload['steps'] }>> {
    return this.http.get<ApiResponse<{ role: string; steps: PersonaPayload['steps'] }>>(`${API_BASE_URL}/persona/options`);
  }

  me(): Observable<ApiResponse<PersonaPayload>> {
    return this.http.get<ApiResponse<PersonaPayload>>(`${API_BASE_URL}/persona/me`);
  }

  save(profile: Record<string, string[]>): Observable<ApiResponse<PersonaPayload>> {
    return this.http.put<ApiResponse<PersonaPayload>>(`${API_BASE_URL}/persona/me`, { profile });
  }

  skip(): Observable<ApiResponse<PersonaPayload>> {
    return this.http.post<ApiResponse<PersonaPayload>>(`${API_BASE_URL}/persona/skip`, {});
  }
}
```

- [ ] **Step 4: Add auth redirect helpers**

In `frontend/src/app/services/auth.service.ts`, add methods:

```typescript
  needsPersonaOnboarding(user: User | null = this.user()): boolean {
    return Boolean(user && user.role !== 'admin' && !user.persona_completed);
  }

  postAuthUrl(user: User | null = this.user()): string {
    return this.needsPersonaOnboarding(user) ? '/onboarding/persona' : '/dashboard';
  }
```

- [ ] **Step 5: Create onboarding component**

Create `frontend/src/app/pages/persona-onboarding.page.ts`:

```typescript
import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { PersonaPayload, PersonaStep } from '../models/persona.model';
import { AuthService } from '../services/auth.service';
import { PersonaService } from '../services/persona.service';

@Component({
  selector: 'app-persona-onboarding-page',
  imports: [RouterLink],
  template: `
    <section class="persona-shell">
      <header class="persona-head">
        <div>
          <span class="badge">个性化画像</span>
          <h1 class="page-title">让 NeuOffer 更懂你</h1>
          <p class="page-subtitle">选择几个方向，我们会优先调整岗位、讨论、学长去向和 AI 工具入口。</p>
        </div>
        <button class="btn btn-ghost" type="button" (click)="skip()">稍后再说</button>
      </header>

      @if (loading) {
        <div class="status">正在加载画像卡片...</div>
      } @else if (error) {
        <div class="status error">{{ error }}</div>
        <a class="btn btn-primary" routerLink="/dashboard">返回首页</a>
      } @else if (completed) {
        <section class="card persona-complete">
          <span class="badge">已生成</span>
          <h2>你的 NeuOffer 画像</h2>
          <div class="summary-tags">
            @for (item of summary(); track item) {
              <span>{{ item }}</span>
            }
          </div>
          <p class="muted">之后你仍可以在“我的”页面重新编辑画像。</p>
          <a class="btn btn-primary" routerLink="/dashboard">进入首页</a>
        </section>
      } @else if (currentStep(); as step) {
        <section class="persona-card">
          <div class="step-meta">
            <span>Step {{ stepIndex + 1 }} / {{ steps.length }}</span>
            <i><b [style.width.%]="progress()"></b></i>
          </div>
          <h2>{{ step.title }}</h2>
          <p>{{ step.description }}</p>

          <div class="persona-options">
            @for (option of step.options; track option.value) {
              <button class="persona-option" type="button" [class.active]="isSelected(step.key, option.value)" (click)="toggle(step.key, option.value)">
                <strong>{{ option.title }}</strong>
                <span>{{ option.hint }}</span>
              </button>
            }
          </div>

          <footer class="persona-actions">
            <button class="btn btn-ghost" type="button" [disabled]="stepIndex === 0" (click)="previous()">上一步</button>
            @if (stepIndex < steps.length - 1) {
              <button class="btn btn-primary" type="button" (click)="next()">下一步</button>
            } @else {
              <button class="btn btn-primary" type="button" [disabled]="saving" (click)="save()">{{ saving ? '保存中...' : '保存画像' }}</button>
            }
          </footer>
        </section>
      }
    </section>
  `,
  styles: `
    .persona-shell { display: grid; gap: 18px; }
    .persona-head { display: flex; justify-content: space-between; gap: 18px; align-items: start; }
    .persona-card, .persona-complete { display: grid; gap: 16px; padding: 20px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow); }
    .persona-card h2, .persona-complete h2 { margin: 0; font-size: 24px; }
    .persona-card p { margin: 0; color: var(--muted); }
    .step-meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--muted); font-weight: 800; }
    .step-meta i { overflow: hidden; width: min(260px, 46vw); height: 8px; border-radius: 999px; background: #edf1f7; }
    .step-meta b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--primary), #14b8a6); }
    .persona-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .persona-option { display: grid; gap: 7px; min-height: 104px; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: #fff; color: var(--text); cursor: pointer; text-align: left; }
    .persona-option:hover, .persona-option.active { border-color: rgba(31, 79, 216, .45); background: #eef3ff; box-shadow: 0 10px 24px rgba(31, 79, 216, .08); }
    .persona-option span { color: var(--muted); line-height: 1.45; }
    .persona-actions { display: flex; justify-content: space-between; gap: 10px; }
    .summary-tags { display: flex; flex-wrap: wrap; gap: 8px; }
    .summary-tags span { padding: 7px 10px; border-radius: 999px; background: #eef3ff; color: var(--primary); font-weight: 800; }
    @media (max-width: 860px) {
      .persona-head, .persona-actions { align-items: stretch; flex-direction: column; }
      .persona-options { grid-template-columns: 1fr; }
    }
  `,
})
export class PersonaOnboardingPage implements OnInit {
  steps: PersonaStep[] = [];
  stepIndex = 0;
  selections: Record<string, string[]> = {};
  payload: PersonaPayload | null = null;
  loading = false;
  saving = false;
  completed = false;
  error = '';

  constructor(
    private readonly persona: PersonaService,
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loading = true;
    this.persona.me().subscribe({
      next: (response) => {
        this.loading = false;
        this.payload = response.data;
        this.steps = response.data.steps;
        this.selections = { ...(response.data.persona_profile?.selections || {}) };
        this.completed = Boolean(response.data.persona_completed && this.steps.length > 0);
        if (response.data.role === 'admin') {
          void this.router.navigateByUrl('/dashboard');
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading = false;
        this.error = err.error?.message || '画像加载失败';
      },
    });
  }

  currentStep(): PersonaStep | null {
    return this.steps[this.stepIndex] || null;
  }

  progress(): number {
    if (this.steps.length === 0) {
      return 0;
    }
    return Math.round(((this.stepIndex + 1) / this.steps.length) * 100);
  }

  isSelected(stepKey: string, value: string): boolean {
    return (this.selections[stepKey] || []).includes(value);
  }

  toggle(stepKey: string, value: string): void {
    const current = new Set(this.selections[stepKey] || []);
    if (current.has(value)) {
      current.delete(value);
    } else {
      current.add(value);
    }
    this.selections = { ...this.selections, [stepKey]: Array.from(current) };
  }

  previous(): void {
    this.stepIndex = Math.max(0, this.stepIndex - 1);
  }

  next(): void {
    this.stepIndex = Math.min(this.steps.length - 1, this.stepIndex + 1);
  }

  save(): void {
    this.saving = true;
    this.persona.save(this.selections).subscribe({
      next: (response) => {
        this.saving = false;
        this.payload = response.data;
        this.completed = true;
        void this.auth.loadMe().subscribe();
      },
      error: (err: { error?: { message?: string } }) => {
        this.saving = false;
        this.error = err.error?.message || '画像保存失败，请稍后重试';
      },
    });
  }

  skip(): void {
    this.persona.skip().subscribe({
      next: () => void this.router.navigateByUrl('/dashboard'),
      error: () => void this.router.navigateByUrl('/dashboard'),
    });
  }

  summary(): string[] {
    return this.payload?.persona_profile?.summary?.length ? this.payload.persona_profile.summary : ['岗位推荐', '社区内容', '学长去向'];
  }
}
```

- [ ] **Step 6: Add route**

In `frontend/src/app/app.routes.ts`, import:

```typescript
import { PersonaOnboardingPage } from './pages/persona-onboarding.page';
```

Add route before `dashboard`:

```typescript
  { path: 'onboarding/persona', component: PersonaOnboardingPage, canActivate: [authGuard] },
```

- [ ] **Step 7: Update register redirect**

In `frontend/src/app/pages/register.page.ts`, change successful navigation from:

```typescript
        void this.router.navigateByUrl('/dashboard');
```

to:

```typescript
        void this.router.navigateByUrl(this.auth.postAuthUrl());
```

- [ ] **Step 8: Update login redirect**

In `frontend/src/app/pages/login.page.ts`, change successful navigation from:

```typescript
        void this.router.navigateByUrl('/dashboard');
```

to:

```typescript
        void this.router.navigateByUrl(this.auth.postAuthUrl());
```

- [ ] **Step 9: Build frontend**

Run:

```powershell
cd frontend
npm run build
```

Expected: Angular build succeeds. If it fails because of unrelated existing dirty changes, record the exact failure and fix only failures caused by this task.

- [ ] **Step 10: Commit Task 3**

Run:

```powershell
git add frontend/src/app/models/persona.model.ts frontend/src/app/services/persona.service.ts frontend/src/app/pages/persona-onboarding.page.ts frontend/src/app/models/user.model.ts frontend/src/app/services/auth.service.ts frontend/src/app/app.routes.ts frontend/src/app/pages/register.page.ts frontend/src/app/pages/login.page.ts
git commit -m "feat: add persona onboarding flow"
```

## Task 4: Frontend Recommendation Surfaces

**Files:**
- Modify: `frontend/src/app/models/dashboard.model.ts`
- Modify: `frontend/src/app/models/job.model.ts`
- Modify: `frontend/src/app/models/post.model.ts`
- Modify: `frontend/src/app/pages/dashboard.page.ts`
- Modify: `frontend/src/app/pages/jobs.page.ts`
- Modify: `frontend/src/app/pages/posts.page.ts`
- Modify: `frontend/src/app/pages/my-work.page.ts`

- [ ] **Step 1: Extend frontend data models**

In `frontend/src/app/models/job.model.ts`, add optional fields to `Job`:

```typescript
  match_score?: number;
  match_reasons?: string[];
```

In `frontend/src/app/models/post.model.ts`, add optional fields to `Post`:

```typescript
  match_score?: number;
  match_reasons?: string[];
```

In `frontend/src/app/models/dashboard.model.ts`, import `Job` and `Post`, then extend `DashboardSummary`:

```typescript
import { Job } from './job.model';
import { Post } from './post.model';
import { PersonaPayload } from './persona.model';

export interface DashboardAlumniRecommendation {
  id: number;
  name: string;
  company: string;
  position?: string | null;
  location?: string | null;
  match_score?: number;
  match_reasons?: string[];
}

export interface DashboardAiTool {
  key: string;
  title: string;
  description: string;
  route: string;
  match_score: number;
}
```

Add to `DashboardSummary`:

```typescript
  persona?: PersonaPayload;
  recommendations?: {
    jobs: Job[];
    posts: Post[];
    alumni: DashboardAlumniRecommendation[];
    ai_tools: DashboardAiTool[];
  };
```

- [ ] **Step 2: Add dashboard persona prompt and recommendation sections**

In `frontend/src/app/pages/dashboard.page.ts`, inject `AuthService` by adding:

```typescript
import { AuthService } from '../services/auth.service';
```

Constructor:

```typescript
  constructor(
    private readonly dashboard: DashboardService,
    readonly auth: AuthService,
  ) {}
```

In the template after page head, add:

```html
    @if (summary?.persona && !summary?.persona?.persona_completed && !auth.hasRole('admin')) {
      <section class="persona-nudge">
        <div>
          <strong>完善画像，让推荐更准</strong>
          <span>选择几个方向后，岗位、讨论、学长去向和 AI 工具会更贴近你。</span>
        </div>
        <a class="btn btn-primary" routerLink="/onboarding/persona">开始选择</a>
      </section>
    }
```

After metric grid, add:

```html
      @if (summary.recommendations) {
        <section class="grid grid-4 recommend-grid">
          <div class="card">
            <h2>推荐岗位</h2>
            @for (job of summary.recommendations.jobs; track job.id) {
              <a class="recommend-row" [routerLink]="['/jobs', job.id]">
                <strong>{{ job.title }}</strong>
                <span>{{ job.company_name }} · {{ job.match_score || 60 }}%</span>
              </a>
            } @empty {
              <p class="muted">完善画像后显示推荐岗位</p>
            }
          </div>
          <div class="card">
            <h2>推荐讨论</h2>
            @for (post of summary.recommendations.posts; track post.id) {
              <a class="recommend-row" [routerLink]="['/posts', post.id]">
                <strong>{{ post.title }}</strong>
                <span>{{ post.match_reasons?.join(' / ') || '与你的画像相关' }}</span>
              </a>
            } @empty {
              <p class="muted">暂无推荐讨论</p>
            }
          </div>
          <div class="card">
            <h2>学长去向</h2>
            @for (alumni of summary.recommendations.alumni; track alumni.id) {
              <a class="recommend-row" routerLink="/alumni">
                <strong>{{ alumni.name }} · {{ alumni.company }}</strong>
                <span>{{ alumni.position || '去向参考' }} · {{ alumni.location || '地点待补充' }}</span>
              </a>
            } @empty {
              <p class="muted">暂无匹配学长去向</p>
            }
          </div>
          <div class="card">
            <h2>AI 工具</h2>
            @for (tool of summary.recommendations.ai_tools; track tool.key) {
              <a class="recommend-row" [href]="tool.route">
                <strong>{{ tool.title }}</strong>
                <span>{{ tool.description }}</span>
              </a>
            } @empty {
              <p class="muted">暂无推荐工具</p>
            }
          </div>
        </section>
      }
```

Add styles:

```css
    .persona-nudge { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 14px; padding: 14px 16px; border: 1px solid rgba(31, 79, 216, .18); border-radius: 8px; background: #eef3ff; }
    .persona-nudge strong { display: block; color: var(--primary); }
    .persona-nudge span { color: var(--muted); }
    .recommend-grid { margin-bottom: 14px; }
    .recommend-row { display: grid; gap: 4px; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .recommend-row:last-child { border-bottom: 0; }
    .recommend-row span { color: var(--muted); font-size: 12px; }
    .recommend-row:hover strong { color: var(--primary); }
    @media (max-width: 860px) { .persona-nudge { align-items: flex-start; flex-direction: column; } }
```

- [ ] **Step 3: Surface job match hints**

In `frontend/src/app/pages/jobs.page.ts`, locate each job card/list item template. Add a match chip near title/meta:

```html
@if (job.match_score) {
  <span class="match-chip">{{ job.match_score }}% 匹配 · {{ job.match_reasons?.[0] || '画像相关' }}</span>
}
```

Add component style:

```css
.match-chip { display: inline-flex; width: fit-content; margin-top: 6px; padding: 4px 8px; border-radius: 999px; background: #eef3ff; color: var(--primary); font-size: 12px; font-weight: 800; }
```

- [ ] **Step 4: Surface post match hints**

In `frontend/src/app/pages/posts.page.ts`, inside `.discussion-meta` or below title, add:

```html
@if (post.match_score) {
  <span class="state-chip">{{ post.match_score }}% 匹配</span>
}
```

The existing `.state-chip` style is sufficient.

- [ ] **Step 5: Add edit persona entry in My Work**

In `frontend/src/app/pages/my-work.page.ts`, inside page head right side or after page head, add:

```html
    <section class="persona-shortcut">
      <div>
        <strong>我的个性化画像</strong>
        <span>随时调整岗位、讨论、学长去向和 AI 工具推荐方向。</span>
      </div>
      <a class="btn btn-ghost" routerLink="/onboarding/persona">编辑画像</a>
    </section>
```

Add styles:

```css
    .persona-shortcut { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 14px; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow); }
    .persona-shortcut strong { display: block; }
    .persona-shortcut span { color: var(--muted); }
    @media (max-width: 860px) { .persona-shortcut { align-items: flex-start; flex-direction: column; } }
```

- [ ] **Step 6: Build frontend**

Run:

```powershell
cd frontend
npm run build
```

Expected: Angular build succeeds.

- [ ] **Step 7: Run backend tests**

Run:

```powershell
python -m unittest tests.test_api_contract -v
```

Expected: all tests pass.

- [ ] **Step 8: Commit Task 4**

Run:

```powershell
git add frontend/src/app/models/dashboard.model.ts frontend/src/app/models/job.model.ts frontend/src/app/models/post.model.ts frontend/src/app/pages/dashboard.page.ts frontend/src/app/pages/jobs.page.ts frontend/src/app/pages/posts.page.ts frontend/src/app/pages/my-work.page.ts
git commit -m "feat: surface persona recommendations"
```

## Task 5: End-to-End Verification and Polish

**Files:**
- Modify only files touched by Tasks 1-4 if verification reveals bugs.

- [ ] **Step 1: Run full backend tests**

Run:

```powershell
python -m unittest tests.test_api_contract -v
```

Expected: all tests pass.

- [ ] **Step 2: Run frontend production build**

Run:

```powershell
cd frontend
npm run build
```

Expected: build succeeds.

- [ ] **Step 3: Manual API smoke test**

Run backend test app or local server if needed, then verify with test client patterns:

```powershell
python -m unittest tests.test_api_contract.ApiContractTestCase.test_persona_options_save_skip_and_me_for_student tests.test_api_contract.ApiContractTestCase.test_dashboard_and_lists_include_persona_recommendations -v
```

Expected: both targeted flows pass.

- [ ] **Step 4: Manual browser smoke test**

Start local servers:

```powershell
python run.py
cd frontend
npm run start -- --host 0.0.0.0 --port 4200
```

Open `http://127.0.0.1:4200/register` and verify:

- Register student account.
- Route lands on `/onboarding/persona`.
- Clicking “稍后再说” reaches dashboard.
- Returning to `/onboarding/persona`, selecting cards, and saving shows summary.
- Dashboard shows recommendation blocks.
- Admin login goes straight to dashboard.

- [ ] **Step 5: Final status check**

Run:

```powershell
git status --short --branch
```

Expected: only intentional uncommitted files remain. Because this repository already had unrelated dirty frontend files before the feature, do not revert them.

## Plan Self-Review

- Spec coverage: Task 1 covers storage/API/admin skip; Task 2 covers rule recommendations; Task 3 covers onboarding flow; Task 4 covers dashboard/jobs/posts/my-work surfaces; Task 5 covers verification.
- Placeholder scan: no task uses TBD/TODO/fill-in placeholders; each code-changing step includes concrete code or exact edit target.
- Type consistency: backend uses `persona_completed`, `persona_skipped_at`, `persona_tags`, `persona_profile`; frontend models use the same names; dashboard payload uses `persona` and `recommendations`.
