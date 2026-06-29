from datetime import datetime, timedelta

from app import db
from app.models import Job, PointsAccount, User, UserBalance


HOT_JOB_SOURCE_NOTE = (
    "岗位方向参考 2026 校招与春招常见需求整理：AI 大模型、AI Agent、数据分析、"
    "大数据、云计算、网络安全、芯片/智能汽车、跨境电商、产品与运营等方向。"
)

DEMO_COMPANIES = [
    {
        "username": "huawei",
        "email": "hr@huawei.com",
        "password": "123456",
        "company_name": "华为技术有限公司",
        "company_description": "ICT 基础设施、云计算、终端与智能汽车解决方案企业。",
    },
    {
        "username": "tencent",
        "email": "hr@tencent.com",
        "password": "123456",
        "company_name": "腾讯科技有限公司",
        "company_description": "互联网产品、云服务、游戏、金融科技与数字内容平台。",
    },
    {
        "username": "alibaba",
        "email": "hr@alibaba.com",
        "password": "123456",
        "company_name": "阿里巴巴集团",
        "company_description": "电商、云计算、企业服务与数字商业平台。",
    },
    {
        "username": "bytedance",
        "email": "campus@bytedance.com",
        "password": "123456",
        "company_name": "字节跳动",
        "company_description": "内容平台、推荐系统、AI 应用与全球化产品公司。",
    },
    {
        "username": "meituan",
        "email": "campus@meituan.com",
        "password": "123456",
        "company_name": "美团",
        "company_description": "本地生活、即时零售、履约配送与到店业务平台。",
    },
    {
        "username": "baidu",
        "email": "campus@baidu.com",
        "password": "123456",
        "company_name": "百度",
        "company_description": "搜索、自动驾驶、智能云与大模型技术企业。",
    },
    {
        "username": "jd",
        "email": "campus@jd.com",
        "password": "123456",
        "company_name": "京东",
        "company_description": "供应链、零售、物流科技与企业服务平台。",
    },
    {
        "username": "xiaomi",
        "email": "campus@xiaomi.com",
        "password": "123456",
        "company_name": "小米集团",
        "company_description": "智能手机、IoT、消费电子与智能汽车企业。",
    },
    {
        "username": "byd",
        "email": "campus@byd.com",
        "password": "123456",
        "company_name": "比亚迪",
        "company_description": "新能源汽车、电池、电子与轨道交通综合企业。",
    },
    {
        "username": "kuaishou",
        "email": "campus@kuaishou.com",
        "password": "123456",
        "company_name": "快手",
        "company_description": "短视频、直播、电商、本地生活与推荐技术平台。",
    },
]

HOT_JOBS = [
    {
        "title": "大模型应用开发工程师",
        "company_name": "字节跳动",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "25k-45k",
        "description": "参与大模型应用、智能助手和知识库问答产品研发，负责 RAG 链路、Agent 工具调用、模型服务接入与工程化落地。",
        "requirements": "熟悉 Python/TypeScript，了解大模型 API、向量数据库、Prompt Engineering；有 LangChain、检索增强或 AI 应用项目经验优先。",
        "publisher": "bytedance",
    },
    {
        "title": "AIGC 产品经理",
        "company_name": "腾讯科技有限公司",
        "job_type": "fulltime",
        "location": "深圳",
        "salary_range": "18k-32k",
        "description": "负责 AIGC 工具型产品的需求分析、功能规划、体验验证和增长指标追踪，推动 AI 能力在业务场景中落地。",
        "requirements": "具备产品设计、用户研究和数据分析能力，理解大模型、多模态或智能办公场景；有校园产品项目经验优先。",
        "publisher": "tencent",
    },
    {
        "title": "推荐算法工程师",
        "company_name": "字节跳动",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "28k-50k",
        "description": "参与内容推荐、搜索排序、用户画像和召回排序模型建设，提升推荐效果、用户留存和业务转化。",
        "requirements": "掌握机器学习、深度学习和常用算法，熟悉 Python、SQL、PyTorch；有推荐系统、NLP 或广告算法项目经验优先。",
        "publisher": "bytedance",
    },
    {
        "title": "数据分析师（商业分析方向）",
        "company_name": "美团",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "16k-28k",
        "description": "围绕用户增长、履约效率和业务经营搭建指标体系，完成专题分析、实验评估和数据看板建设。",
        "requirements": "熟练 SQL、Excel/Python，具备统计分析和业务拆解能力；理解 A/B 实验、漏斗分析和可视化表达。",
        "publisher": "meituan",
    },
    {
        "title": "数据开发工程师",
        "company_name": "阿里巴巴集团",
        "job_type": "fulltime",
        "location": "杭州",
        "salary_range": "20k-35k",
        "description": "负责离线与实时数据链路开发，建设数据仓库、指标平台和数据质量监控能力。",
        "requirements": "熟悉 SQL、Python/Java，了解 Spark、Flink、Hive、Kafka 等大数据技术；有数据仓库建模经验优先。",
        "publisher": "alibaba",
    },
    {
        "title": "云计算后端工程师",
        "company_name": "华为技术有限公司",
        "job_type": "fulltime",
        "location": "深圳",
        "salary_range": "18k-32k",
        "description": "参与云基础设施、微服务平台和企业级 API 的研发，负责高可用服务设计、性能优化和问题排查。",
        "requirements": "熟悉 Java/Python/Go 任一语言，理解数据库、缓存、消息队列、Linux 和基础算法；有分布式系统项目经验优先。",
        "publisher": "huawei",
    },
    {
        "title": "网络安全工程师",
        "company_name": "华为技术有限公司",
        "job_type": "fulltime",
        "location": "成都",
        "salary_range": "16k-28k",
        "description": "参与安全攻防、漏洞分析、主机与网络安全检测、云安全策略建设，提升业务系统安全水位。",
        "requirements": "了解 Web 安全、渗透测试、Linux、脚本开发和常见安全工具；有 CTF、漏洞挖掘或安全竞赛经历优先。",
        "publisher": "huawei",
    },
    {
        "title": "测试开发工程师",
        "company_name": "腾讯科技有限公司",
        "job_type": "fulltime",
        "location": "广州",
        "salary_range": "15k-26k",
        "description": "负责服务端、客户端或平台型产品的自动化测试、质量工具建设、持续集成和稳定性保障。",
        "requirements": "熟悉 Python/Java，了解接口测试、自动化测试、性能测试和 CI/CD；具备质量意识和问题定位能力。",
        "publisher": "tencent",
    },
    {
        "title": "前端开发工程师",
        "company_name": "美团",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "16k-30k",
        "description": "负责招聘管理后台、数据看板、运营工具和用户端体验建设，推动组件化、性能优化和前端工程化。",
        "requirements": "熟悉 TypeScript、Vue/React/Angular，理解浏览器机制、组件设计和接口联调；有复杂表单或数据可视化经验优先。",
        "publisher": "meituan",
    },
    {
        "title": "后端开发实习生",
        "company_name": "阿里巴巴集团",
        "job_type": "internship",
        "location": "杭州",
        "salary_range": "250-400元/天",
        "description": "参与电商与企业服务场景下的服务端功能开发、接口调试、数据处理和线上问题分析。",
        "requirements": "熟悉 Java/Python/Go 任一语言，掌握数据库和常见数据结构；每周实习 4 天及以上、可连续 3 个月优先。",
        "publisher": "alibaba",
    },
    {
        "title": "AI 算法实习生",
        "company_name": "华为技术有限公司",
        "job_type": "internship",
        "location": "沈阳",
        "salary_range": "220-350元/天",
        "description": "参与智能匹配、简历解析、文本分类和推荐模型实验，协助完成数据清洗、模型训练和效果评估。",
        "requirements": "了解机器学习基础，熟悉 Python，有 PyTorch、NLP、数据分析或算法竞赛项目经验优先。",
        "publisher": "huawei",
    },
    {
        "title": "产品运营专员",
        "company_name": "腾讯科技有限公司",
        "job_type": "fulltime",
        "location": "武汉",
        "salary_range": "12k-20k",
        "description": "围绕校园招聘活动、企业品牌传播、社群运营和用户转化链路进行运营策划、数据复盘与内容产出。",
        "requirements": "具备清晰表达、数据分析和项目推进能力；有校园活动、社群运营、新媒体或增长项目经验优先。",
        "publisher": "tencent",
    },
    {
        "title": "智能硬件嵌入式工程师",
        "company_name": "华为技术有限公司",
        "job_type": "fulltime",
        "location": "东莞",
        "salary_range": "18k-32k",
        "description": "参与智能终端、IoT 设备和底层驱动开发，负责模块调试、性能优化和可靠性验证。",
        "requirements": "熟悉 C/C++、Linux/RTOS、通信协议和基础硬件知识；有嵌入式系统、单片机或 IoT 项目经验优先。",
        "publisher": "huawei",
    },
    {
        "title": "智能制造工业软件工程师",
        "company_name": "阿里巴巴集团",
        "job_type": "fulltime",
        "location": "南京",
        "salary_range": "17k-30k",
        "description": "参与工业数据采集、生产排程、质量追溯和制造协同系统研发，推动制造场景数字化升级。",
        "requirements": "熟悉 Java/Python、数据库和 Web 开发，了解 MES、IoT、数据可视化或工业软件场景优先。",
        "publisher": "alibaba",
    },
    {
        "title": "跨境电商运营管培生",
        "company_name": "阿里巴巴集团",
        "job_type": "fulltime",
        "location": "广州",
        "salary_range": "10k-18k",
        "description": "负责跨境商家增长、商品运营、营销活动和数据复盘，协同产品、供应链和市场团队提升转化。",
        "requirements": "具备英语沟通、数据分析和项目协作能力；有电商运营、内容运营或海外市场项目经验优先。",
        "publisher": "alibaba",
    },
    {
        "title": "企业服务解决方案顾问",
        "company_name": "腾讯科技有限公司",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "13k-24k",
        "description": "面向教育、金融、制造等行业客户梳理数字化需求，输出云、协同办公、数据平台等解决方案。",
        "requirements": "具备沟通表达、方案写作和基础技术理解能力；计算机、管理、信息系统等专业优先。",
        "publisher": "tencent",
    },
    {
        "title": "AI Agent 开发工程师",
        "company_name": "百度",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "24k-42k",
        "description": "负责智能体应用的任务规划、工具调用、记忆管理和评测体系建设，推动 Agent 在搜索、办公和企业服务场景落地。",
        "requirements": "熟悉 Python/TypeScript，理解 LLM、函数调用、RAG、工作流编排和评测方法；有智能体或插件系统项目经验优先。",
        "publisher": "baidu",
    },
    {
        "title": "大模型算法工程师",
        "company_name": "华为技术有限公司",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "30k-55k",
        "description": "参与大模型训练、微调、推理加速和评测优化，支持行业大模型和企业级智能应用建设。",
        "requirements": "掌握机器学习、深度学习、NLP 基础，熟悉 PyTorch、分布式训练或模型压缩；有论文、竞赛或大模型项目优先。",
        "publisher": "huawei",
    },
    {
        "title": "多模态算法工程师",
        "company_name": "腾讯科技有限公司",
        "job_type": "fulltime",
        "location": "深圳",
        "salary_range": "28k-50k",
        "description": "面向图文理解、视频生成、内容审核和智能创作场景，建设多模态模型训练、评估与工程部署能力。",
        "requirements": "熟悉 CV/NLP/Transformer，掌握 PyTorch、OpenCV 或多模态预训练方法；有视觉语言模型项目经验优先。",
        "publisher": "tencent",
    },
    {
        "title": "搜索排序算法工程师",
        "company_name": "百度",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "26k-48k",
        "description": "负责搜索召回、排序、意图理解和效果评估，提升信息检索质量和用户体验。",
        "requirements": "熟悉机器学习、信息检索、NLP、推荐/排序模型；具备 Python/C++、SQL 和数据分析能力。",
        "publisher": "baidu",
    },
    {
        "title": "大数据平台工程师",
        "company_name": "京东",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "20k-36k",
        "description": "参与数据湖、实时计算、指标平台和数据治理系统研发，支撑供应链、零售和物流业务数据化运营。",
        "requirements": "熟悉 Java/Scala/Python，了解 Spark、Flink、Kafka、Hive、ClickHouse 等技术；有高并发数据链路经验优先。",
        "publisher": "jd",
    },
    {
        "title": "数据产品经理",
        "company_name": "美团",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "18k-32k",
        "description": "负责数据看板、经营分析平台和智能决策工具规划，连接业务目标、数据指标和产品体验。",
        "requirements": "理解指标体系、数据仓库和 BI 工具，具备产品方案、用户调研和跨团队推进能力；有 SQL 能力优先。",
        "publisher": "meituan",
    },
    {
        "title": "商业化数据分析师",
        "company_name": "快手",
        "job_type": "fulltime",
        "location": "杭州",
        "salary_range": "16k-30k",
        "description": "围绕广告、电商和内容生态进行商业分析、策略评估、实验设计和增长机会挖掘。",
        "requirements": "熟练 SQL/Python，具备统计分析、A/B 实验和可视化表达能力；对内容平台或商业化业务有理解优先。",
        "publisher": "kuaishou",
    },
    {
        "title": "安全运营工程师",
        "company_name": "京东",
        "job_type": "fulltime",
        "location": "成都",
        "salary_range": "15k-28k",
        "description": "负责安全监控、告警处置、日志分析、应急响应和安全自动化工具建设，保障业务稳定运行。",
        "requirements": "熟悉 Linux、网络协议、Web 安全和脚本开发；了解 SIEM、漏洞扫描、威胁情报或攻防演练优先。",
        "publisher": "jd",
    },
    {
        "title": "云原生平台工程师",
        "company_name": "阿里巴巴集团",
        "job_type": "fulltime",
        "location": "杭州",
        "salary_range": "22k-40k",
        "description": "负责 Kubernetes、微服务治理、DevOps 平台和可观测性系统建设，提升研发交付效率和稳定性。",
        "requirements": "熟悉 Go/Java/Python，理解容器、K8s、服务网格、CI/CD 和 Linux；有云原生项目经验优先。",
        "publisher": "alibaba",
    },
    {
        "title": "SRE 稳定性工程师",
        "company_name": "字节跳动",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "24k-42k",
        "description": "负责大规模在线服务的容量规划、监控告警、故障演练和自动化运维，保障核心业务高可用。",
        "requirements": "熟悉 Linux、网络、数据库、脚本开发和可观测性工具；有高并发系统或云平台经验优先。",
        "publisher": "bytedance",
    },
    {
        "title": "芯片验证工程师",
        "company_name": "小米集团",
        "job_type": "fulltime",
        "location": "南京",
        "salary_range": "18k-34k",
        "description": "参与芯片模块验证、仿真平台搭建、验证用例开发和覆盖率分析，支持智能终端芯片研发。",
        "requirements": "电子、微电子、计算机相关专业，熟悉 Verilog/SystemVerilog、UVM、脚本语言和数字电路基础。",
        "publisher": "xiaomi",
    },
    {
        "title": "智能汽车软件工程师",
        "company_name": "比亚迪",
        "job_type": "fulltime",
        "location": "深圳",
        "salary_range": "17k-32k",
        "description": "参与智能座舱、车联网、自动驾驶平台或车端中间件开发，支持整车智能化能力迭代。",
        "requirements": "熟悉 C++/Java/Python 任一语言，了解 Linux、通信协议、嵌入式或车载软件开发；有汽车电子项目经验优先。",
        "publisher": "byd",
    },
    {
        "title": "自动驾驶感知算法工程师",
        "company_name": "小米集团",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "28k-52k",
        "description": "负责视觉、激光雷达或多传感器融合感知算法研发，提升自动驾驶场景识别与安全能力。",
        "requirements": "熟悉计算机视觉、深度学习、点云处理或多传感器融合；掌握 C++/Python/PyTorch，具备算法落地能力。",
        "publisher": "xiaomi",
    },
    {
        "title": "供应链计划分析师",
        "company_name": "京东",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "13k-24k",
        "description": "负责需求预测、库存周转、履约效率和供应链成本分析，推动供应链策略优化。",
        "requirements": "具备数据分析、业务建模和沟通协作能力，熟悉 SQL/Excel/Python；供应链、物流、统计相关专业优先。",
        "publisher": "jd",
    },
    {
        "title": "跨境电商数据运营",
        "company_name": "阿里巴巴集团",
        "job_type": "internship",
        "location": "广州",
        "salary_range": "180-300元/天",
        "description": "参与跨境商家运营、商品增长、活动复盘和海外市场数据分析，协助提升商家转化和留存。",
        "requirements": "熟悉 Excel/SQL，具备英语读写、数据敏感度和内容运营能力；每周实习 4 天以上优先。",
        "publisher": "alibaba",
    },
    {
        "title": "增长运营实习生",
        "company_name": "快手",
        "job_type": "internship",
        "location": "北京",
        "salary_range": "180-280元/天",
        "description": "参与用户增长、活动运营、内容策略和数据复盘，协助搭建增长实验和运营看板。",
        "requirements": "具备内容敏感度、数据分析和执行推进能力；有社群、新媒体、校园活动或增长项目经验优先。",
        "publisher": "kuaishou",
    },
    {
        "title": "AI 产品运营",
        "company_name": "百度",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "14k-26k",
        "description": "负责 AI 工具产品的用户运营、提示词模板、案例沉淀和增长活动，提升产品活跃和留存。",
        "requirements": "理解 AI 工具和用户场景，具备内容策划、数据分析、项目推进能力；会使用 AI 提效工具优先。",
        "publisher": "baidu",
    },
    {
        "title": "HR 数字化产品专员",
        "company_name": "腾讯科技有限公司",
        "job_type": "fulltime",
        "location": "深圳",
        "salary_range": "12k-22k",
        "description": "参与招聘、人才发展和组织效能产品建设，用数据与 AI 工具提升 HR 工作效率和候选人体验。",
        "requirements": "人力资源、管理、信息系统或计算机相关专业，具备流程梳理、数据分析和系统产品意识。",
        "publisher": "tencent",
    },
    {
        "title": "售前技术支持工程师",
        "company_name": "华为技术有限公司",
        "job_type": "fulltime",
        "location": "武汉",
        "salary_range": "14k-26k",
        "description": "面向政企客户完成技术交流、方案设计、产品演示和项目落地支持，连接客户需求与交付团队。",
        "requirements": "具备计算机、通信、云计算或网络基础，表达清晰、学习能力强；有竞赛、项目或客户沟通经历优先。",
        "publisher": "huawei",
    },
    {
        "title": "视觉设计师（AI 工具方向）",
        "company_name": "小米集团",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "12k-24k",
        "description": "负责智能硬件、App 或活动视觉设计，探索 AI 设计工具在素材生成、风格迭代和效率提升中的应用。",
        "requirements": "具备视觉设计、品牌表达和交互理解能力，熟悉 Figma/PS/AI 工具；有 AIGC 视觉作品集优先。",
        "publisher": "xiaomi",
    },
    {
        "title": "机器人控制算法工程师",
        "company_name": "比亚迪",
        "job_type": "fulltime",
        "location": "深圳",
        "salary_range": "22k-40k",
        "description": "参与工业机器人、移动机器人或智能制造设备的运动控制、路径规划和系统调试。",
        "requirements": "熟悉 C++/Python、控制理论、运动规划或 SLAM；有机器人竞赛、仿真或工程项目经验优先。",
        "publisher": "byd",
    },
    {
        "title": "新能源电池研发工程师",
        "company_name": "比亚迪",
        "job_type": "fulltime",
        "location": "西安",
        "salary_range": "16k-30k",
        "description": "参与电池材料、结构设计、测试验证和工艺优化，支持新能源产品性能与安全提升。",
        "requirements": "材料、化学、机械、电气等相关专业，具备实验设计、数据分析和工程问题定位能力。",
        "publisher": "byd",
    },
    {
        "title": "财务数据分析管培生",
        "company_name": "京东",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "11k-20k",
        "description": "参与经营预算、成本分析、财务模型和管理报表建设，支持业务经营决策。",
        "requirements": "财务、会计、统计、数据分析相关专业，熟悉 Excel/SQL/BI 工具；具备业务意识和严谨性。",
        "publisher": "jd",
    },
    {
        "title": "用户研究员",
        "company_name": "美团",
        "job_type": "fulltime",
        "location": "北京",
        "salary_range": "13k-24k",
        "description": "负责用户访谈、问卷调研、体验评估和机会洞察，帮助产品团队理解用户需求与行为变化。",
        "requirements": "心理学、社会学、统计、设计或相关专业，掌握定性/定量研究方法；有互联网产品研究经验优先。",
        "publisher": "meituan",
    },
    {
        "title": "国际化内容运营",
        "company_name": "字节跳动",
        "job_type": "fulltime",
        "location": "上海",
        "salary_range": "14k-28k",
        "description": "负责海外内容生态、创作者运营、活动策划和数据复盘，提升国际化产品内容质量与增长效率。",
        "requirements": "英语或小语种能力强，具备内容敏感度、跨文化沟通和数据分析能力；有海外产品或内容运营经验优先。",
        "publisher": "bytedance",
    },
]


def ensure_demo_company_accounts():
    users = {}
    for item in DEMO_COMPANIES:
        user = User.query.filter_by(username=item["username"]).first()
        if not user:
            user = User(username=item["username"], email=item["email"], role="company")
            user.set_password(item["password"])
            db.session.add(user)
        user.email = item["email"]
        user.role = "company"
        user.company_name = item["company_name"]
        user.company_description = item["company_description"]
        user.is_verified = True
        if not user.points_account:
            user.points_account = PointsAccount(balance=0, total_earned=0, total_spent=0, login_streak=0)
        if not user.balance_info:
            user.balance_info = UserBalance(balance=0, total_recharged=0, total_spent=0, vip_level=0)
        users[item["username"]] = user

    db.session.flush()
    return users


def seed_hot_jobs(minimum=24):
    company_users = ensure_demo_company_accounts()
    created = 0

    for index, item in enumerate(HOT_JOBS):
        publisher = company_users.get(item["publisher"]) or next(iter(company_users.values()))
        job = Job.query.filter_by(title=item["title"], company_name=item["company_name"]).first()
        if not job:
            job = Job(title=item["title"], company_name=item["company_name"], publisher_id=publisher.id)
            db.session.add(job)
            created += 1

        job.job_type = item["job_type"]
        job.location = item["location"]
        job.salary_range = item["salary_range"]
        job.description = item["description"]
        job.requirements = item["requirements"]
        job.status = item.get("status", "active")
        job.publisher_id = publisher.id
        job.created_at = job.created_at or (datetime.utcnow() - timedelta(days=index % 12))

    source = list(HOT_JOBS)
    variant_index = 0
    while Job.query.count() < minimum:
        template = source[variant_index % len(source)]
        publisher = company_users.get(template["publisher"]) or next(iter(company_users.values()))
        location = ["北京", "上海", "深圳", "杭州", "广州", "成都", "武汉", "南京", "西安", "苏州", "大连", "沈阳"][
            (created + variant_index + 3) % 12
        ]
        title = f"{template['title']}（{location}校招）"
        if Job.query.filter_by(title=title, company_name=template["company_name"]).first():
            variant_index += 1
            if variant_index > len(source) * 3:
                break
            continue
        variant_index += 1
        created_at = datetime.utcnow() - timedelta(days=(created + variant_index + 5) % 18)
        if created_at > datetime.utcnow():
            created_at = datetime.utcnow()
        if Job.query.count() >= minimum:
            break
        db.session.add(
            Job(
                title=title,
                company_name=template["company_name"],
                job_type=template["job_type"],
                location=location,
                salary_range=template["salary_range"],
                description=template["description"],
                requirements=template["requirements"],
                status="active",
                publisher_id=publisher.id,
                created_at=created_at,
            )
        )
        created += 1

    db.session.commit()
    return created
