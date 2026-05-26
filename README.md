# NeuOffer - 东北大学就业服务平台

NeuOffer 是一个基于原 Flask B/S 项目叠加改造的前后端分离就业服务平台。原有 Flask 模板页面、历史路由和业务功能均保留；本次课程改造新增 Flask REST API 与 Angular Standalone SPA，重点覆盖岗位招聘闭环、解忧小铺社区、学长去向管理。

## 技术栈

- 后端：Flask 3、Flask-SQLAlchemy、Flask-Login、Flask-CORS、JWT
- 前端：Angular 21.2.1（满足 Angular 17+）、Standalone Components、Angular Router、HttpClient、RxJS
- 数据库：SQLite
- UI：Bootstrap 风格的响应式页面

## 项目结构

```text
NeuOffer-项目代码包/
├── app/                    # 原 Flask 应用，保留模板页面与旧路由
│   ├── api/                # 新增 REST API 层，统一挂载到 /api/v1
│   ├── auth/ jobs/ main/   # 原业务蓝图继续可用
│   ├── templates/          # 原 Jinja2 页面保留
│   └── models.py           # SQLAlchemy 数据模型
├── frontend/               # 新增 Angular SPA
├── instance/neuoffer.db    # SQLite 数据库
├── run.py                  # Flask 启动与初始化入口
├── requirements.txt        # Python 依赖
└── tests/                  # API 合同测试
```

## 后端运行

```powershell
pip install -r requirements.txt
python run.py test
python run.py
```

后端地址：http://127.0.0.1:5000

原 Flask 页面仍可访问，例如 `/jobs/list`、`/shop`、`/alumni-manage`。新增 API 统一以 `/api/v1` 开头。

## 前端运行

PowerShell 默认可能禁止执行 `npm.ps1`，建议使用 `npm.cmd`：

```powershell
cd frontend
npm.cmd install
npm.cmd start
```

前端地址：http://127.0.0.1:4200

生产构建：

```powershell
cd frontend
npm.cmd run build
```

## 测试账号

运行 `python run.py test` 后可使用：

| 角色 | 用户名 | 密码 |
| --- | --- | --- |
| 管理员 | admin | admin123 |
| 学生 | student1 | 123456 |
| 学生 | student2 | 123456 |
| 学生 | student3 | 123456 |
| 企业 | huawei | 123456 |
| 企业 | tencent | 123456 |
| 企业 | alibaba | 123456 |

## API 概览

统一响应格式：

```json
{
  "data": {},
  "message": "操作成功",
  "error": null
}
```

主要接口：

- `POST /api/v1/auth/register` 注册
- `POST /api/v1/auth/login` 登录并返回 JWT
- `GET /api/v1/auth/me` 获取当前用户
- `GET /api/v1/jobs` 岗位列表、搜索、筛选
- `GET /api/v1/jobs/<id>` 岗位详情
- `POST /api/v1/jobs` 发布岗位，企业/管理员
- `PUT /api/v1/jobs/<id>` 编辑岗位，发布者/管理员
- `DELETE /api/v1/jobs/<id>` 删除岗位，发布者/管理员
- `POST /api/v1/jobs/<id>/apply` 学生投递
- `GET /api/v1/applications/me` 我的投递
- `GET /api/v1/jobs/<id>/applications` 企业查看岗位申请
- `PATCH /api/v1/applications/<id>/status` 更新申请状态
- `GET /api/v1/posts` 帖子列表
- `POST /api/v1/posts` 发布帖子
- `GET /api/v1/posts/<id>` 帖子详情
- `POST /api/v1/posts/<id>/replies` 回复帖子
- `POST /api/v1/posts/<id>/like` 点赞/取消点赞
- `DELETE /api/v1/posts/<id>` 作者/管理员删除帖子
- `GET /api/v1/alumni` 学长去向列表
- `POST /api/v1/alumni` 管理员新增学长去向
- `PUT /api/v1/alumni/<id>` 管理员编辑学长去向
- `DELETE /api/v1/alumni/<id>` 管理员删除学长去向
- `GET /api/v1/dashboard/summary` 仪表盘统计

## 架构改造说明

- 原 Flask routes：继续保留模板渲染功能；新增 `app/api/` 提供 RESTful JSON endpoints。
- 原 Jinja2 templates：作为历史 B/S 页面保留；新增 Angular pages/components 承担本次作业主要前端成果。
- 原 Flask-WTF 表单：迁移为 Angular 响应式表单/模板表单，同时后端 API 保留必要字段校验。
- 原 Flash 消息：迁移为 Angular 页面内成功、失败、加载中、空数据提示。
- 原 Flask-Login/session：旧页面继续可用；新增 API 使用 JWT，Angular Interceptor 自动附加 `Authorization: Bearer <token>`。
- 原 Bootstrap 页面样式：升级为 Angular 组件化布局，并保持 NeuOffer 原有简洁校园招聘风格。

## 验证命令

```powershell
python -m unittest tests.test_api_contract -v
cd frontend
npm.cmd run build
```

## 提交前清理

按任务书要求，提交压缩包前请删除：

- `frontend/node_modules`
- `frontend/dist`
- `frontend/.angular/cache`
- `__pycache__`
- 本地虚拟环境目录
