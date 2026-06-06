# NeuOffer 个性化画像卡片引导设计

日期：2026-06-06

## 背景

NeuOffer 当前是 Flask REST API + Angular Standalone SPA。注册和登录成功后会直接进入 `/dashboard`，用户模型中还没有画像、偏好或推荐标签字段。平台已有四类可被个性化推荐的内容：岗位、解忧小铺帖子、学长去向、AI 求职工具。

本设计新增一套“可跳过但持续提醒”的个性化画像卡片流程，用卡片选择刻画用户人物肖像，并用规则匹配先落地精准内容投放。

## 已确认决策

- 适用角色：学生和企业都支持，学生优先；管理员跳过画像引导。
- 完成策略：不强制完成。用户可以跳过注册后的画像流程，但 dashboard、岗位页和个人中心持续显示补全入口。
- 推荐范围：岗位推荐、社区帖子推荐、学长去向推荐、AI 工具入口四类内容都接入画像信号。
- 交互方向：采用“分步向导式流程 + 画像拼图式卡片视觉”。每一步问题少、卡片可多选，最后生成画像摘要。

## 参考原则

- LinkedIn 的岗位偏好会使用职位、地点、工作方式和雇佣类型来个性化岗位推荐，并允许用户后续更新偏好。
- Netflix 在新账号或新 profile 创建时会让用户选择少量喜欢的内容来冷启动推荐，且该步骤可跳过；后续行为会逐渐覆盖初始偏好。
- Spotify Taste Profile 强调让用户看到系统如何理解自己的兴趣，并提供调整推荐的控制入口。
- Material Design 的 Cards 和 Chips 适合表达可扫描、可选择的偏好单元。

参考链接：

- https://www.linkedin.com/help/billing/answer/a512279
- https://help.netflix.com/en/node/100639
- https://support.spotify.com/us/article/your-taste-profile/
- https://m3.material.io/components/chips/overview
- https://m3.material.io/components/cards/overview

## 用户流程

### 注册后

1. 用户完成注册并获得登录态。
2. 前端跳转到 `/onboarding/persona`，页面说明“选择几个方向，让 NeuOffer 推荐更准”。
3. 用户可以点击“开始选择”，也可以点击“稍后再说”直接进入 `/dashboard`。
4. 选择完成后保存画像，显示画像摘要，再进入 `/dashboard`。

### 首次登录后

1. 登录成功后根据当前用户信息判断 `persona_completed`。
2. 如果未完成且角色不是 admin，跳转到 `/onboarding/persona` 或在 dashboard 顶部显示补全提示。
3. 用户跳过后记录 `persona_skipped_at`，避免每次登录强制打断；dashboard 仍保留轻量提醒。

### 后续编辑

1. 在“我的”页面提供“编辑画像”入口。
2. 用户可随时修改卡片选择。
3. 保存后刷新本地 user 信息和推荐数据。

## 卡片内容

### 学生画像

步骤一：求职阶段

- 寻找暑期实习
- 准备秋招/春招
- 准备考研/保研后的求职
- 了解行业和岗位

步骤二：目标方向

- 前端开发
- 后端开发
- 算法/AI
- 数据分析
- 产品/运营
- 测试/安全

步骤三：城市和工作方式

- 沈阳/东北
- 北京/上海
- 深圳/广州
- 杭州/南京
- 远程/混合
- 可接受异地

步骤四：内容偏好

- 岗位机会
- 面试经验
- 简历优化
- Offer 对比
- 学长去向
- AI 模拟面试

### 企业画像

步骤一：招聘方向

- 技术研发
- 算法/数据
- 产品运营
- 市场销售
- 职能支持

步骤二：目标学生

- 实习生
- 应届毕业生
- 有项目经验
- 有竞赛经历
- 可长期培养

步骤三：用工方式

- 全职
- 实习
- 远程/混合
- 本地办公
- 可转正

步骤四：关注内容

- 发布岗位
- 管理投递
- 了解学生偏好
- 校友去向数据
- 招聘运营建议

## 数据模型

在 `users` 表新增画像相关字段：

- `persona_completed`: Boolean，默认 `False`。
- `persona_skipped_at`: DateTime，可空。
- `persona_role`: String，记录画像类型，值为 `student` 或 `company`。
- `persona_tags`: Text，JSON 数组，保存扁平化标签。
- `persona_profile`: Text，JSON 对象，保存分步骤选择和画像摘要。
- `persona_updated_at`: DateTime，可空。

前端 `User` 模型同步增加这些字段。为了降低迁移成本，当前项目启动时已有 `db.create_all()`，实现时需要补一段轻量 schema ensure 逻辑或显式迁移脚本，避免已有 SQLite 数据库缺列。

## API 设计

新增接口：

- `GET /api/v1/persona/options`：按当前用户角色返回卡片配置。
- `GET /api/v1/persona/me`：返回当前用户画像、完成度、是否跳过。
- `PUT /api/v1/persona/me`：保存画像选择，生成 `persona_tags` 和摘要。
- `POST /api/v1/persona/skip`：记录跳过时间。

接口均需要登录态。管理员调用时返回空配置和 `completed: true`，避免后台流程受影响。

## 推荐规则

先做规则匹配，不引入复杂算法。

### 岗位

- 目标方向匹配岗位标题、描述、要求时加分。
- 城市匹配岗位地点时加分。
- 求职阶段匹配 `job_type` 时加分。
- 企业用户画像不影响公开岗位列表，只影响企业工作台提示。

### 社区帖子

- 内容偏好映射帖子分类：面试经验、简历优化、Offer 对比、求职心情、综合。
- 目标方向匹配标题、内容和标签时加分。
- 推荐标签命中越多，排序越靠前。

### 学长去向

- 学生的目标方向、城市、专业信息匹配 alumni 的职位、公司、地点、专业。
- dashboard 显示“与你画像相近的学长去向”。

### AI 工具入口

- 选择“简历优化”则优先展示简历优化。
- 选择“面试经验”或“AI 模拟面试”则优先展示模拟面试。
- 选择“了解行业和岗位”则优先展示职业规划/岗位匹配。

## 前端结构

新增：

- `frontend/src/app/pages/persona-onboarding.page.ts`
- `frontend/src/app/services/persona.service.ts`
- `frontend/src/app/models/persona.model.ts`

修改：

- `app.routes.ts` 增加 `/onboarding/persona`。
- `auth.service.ts` 增加画像字段保存和刷新。
- `register.page.ts` 注册成功后跳到画像页。
- `login.page.ts` 登录成功后按画像状态决定跳转画像页或 dashboard。
- `dashboard.page.ts` 增加补全提醒和个性化推荐区。
- `jobs.page.ts`、`posts.page.ts` 后续接入推荐排序提示。
- `my-work.page.ts` 增加编辑画像入口。

## 视觉设计

- 页面不是营销落地页，而是可用的 onboarding 工具。
- 顶部显示简短标题、完成进度和“稍后再说”。
- 主体为卡片网格，桌面端 3 列，移动端 1 列。
- 卡片使用 6 到 8px 圆角，选中态有清晰边框、背景和勾选标记。
- 每张卡片包含短标题、解释、标签感的小字，不使用长段说明。
- 底部固定当前步骤操作：上一步、下一步、保存画像。
- 完成页展示“你的 NeuOffer 画像”：3 到 5 个标签、内容推荐说明、进入首页按钮。

## 空状态和错误

- API 加载失败时，画像页允许返回 dashboard，不阻塞主流程。
- 保存失败时保留本地选择并提示重试。
- 无可选项时显示“稍后完善画像”，并提供返回首页。
- 跳过接口失败时也允许前端进入 dashboard，但保留补全提醒。

## 隐私和透明度

- 页面文案明确说明：画像只用于 NeuOffer 内的岗位、帖子、学长去向和 AI 工具排序。
- 用户可以随时修改画像。
- 不采集敏感人口统计信息，不将画像暴露给其他普通用户。
- 企业用户的招聘画像仅用于企业侧推荐和管理提示。

## 测试计划

后端：

- 注册学生后默认 `persona_completed=False`。
- 管理员 `GET /persona/me` 返回已完成或跳过态。
- 学生保存画像后能在 `/auth/me` 看到画像字段。
- 跳过画像后记录 `persona_skipped_at`。
- 未登录访问画像接口返回 401。

前端：

- 注册成功进入画像页。
- 登录未完成画像的学生/企业进入画像页或显示补全提醒。
- 管理员登录直接进 dashboard。
- 卡片多选、上一步/下一步、跳过、保存状态正确。
- `npm run build` 通过。

## 非目标

- 不实现机器学习推荐。
- 不接第三方推荐服务。
- 不强制用户完成画像。
- 不把画像公开给其他用户查看。
