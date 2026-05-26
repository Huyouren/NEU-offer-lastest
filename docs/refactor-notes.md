# NeuOffer 前后端分离改造说明

## 改造原则

本次改造基于原有 Flask 项目叠加实现，不删除原 Jinja2 页面、旧路由和已有业务能力。后端新增 REST API，前端新增 Angular SPA，形成课程要求的前后端分离成果。

## 原系统到新系统的对应关系

| 原 Flask 单体能力 | 新前后端分离实现 |
| --- | --- |
| `auth/routes.py` 登录注册页面 | `/api/v1/auth/*` JSON 接口 + Angular 登录/注册页 |
| `jobs/routes.py` 岗位模板页面 | `/api/v1/jobs` 岗位 CRUD API + Angular 岗位中心 |
| `applications/routes.py` 投递页面 | `/api/v1/applications/*` + Angular 我的工作台 |
| `main/routes.py` 解忧小铺接口和页面 | `/api/v1/posts/*` + Angular 解忧小铺页面 |
| `main/routes.py` 学长去向管理页面 | `/api/v1/alumni/*` + Angular 管理员维护页面 |
| Flask-WTF 表单 | Angular 表单校验 + Flask API 后端校验 |
| Flask Flash 消息 | Angular 页面内状态提示 |
| Flask-Login session | JWT + Auth Interceptor + Router Guard |

## Angular 路由

- `/dashboard` 平台仪表盘
- `/login` 登录
- `/register` 注册
- `/jobs` 岗位列表与搜索
- `/jobs/new` 发布岗位
- `/jobs/:id` 岗位详情和投递
- `/jobs/:id/edit` 编辑岗位
- `/my-work` 我的投递/我的岗位
- `/posts` 解忧小铺
- `/posts/:id` 帖子详情、回复、点赞
- `/alumni` 学长去向展示
- `/alumni/manage` 管理员维护学长去向

## 课程要求覆盖

- 后端保留 Flask + SQLAlchemy，新增 RESTful JSON API。
- 数据库包含用户、岗位、投递、帖子、回复、学长去向等多张关联表。
- 岗位、帖子、学长去向具备列表、详情、新增、编辑或删除流程。
- JWT 登录认证、角色权限、资源所有者权限均在 API 层实现。
- Angular 使用 Standalone Components、Router、HttpClient、Service、Guard、Interceptor。
- 岗位搜索使用 `Subject + debounceTime + switchMap` 展示 RxJS 异步请求切换。
- 页面包含加载中、错误、空数据、成功反馈等交互状态。
