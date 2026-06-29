import requests
import json
from flask import current_app


DEEPSEEK_DEFAULT_API_BASE = "https://api.deepseek.com"
DEEPSEEK_DEFAULT_MODEL = "deepseek-v4-flash"
LEGACY_DEEPSEEK_MODELS = {"deepseek-chat", "deepseek-reasoner"}
PLACEHOLDER_API_KEYS = {
    "your-deepseek-api-key",
    "your-deepseek-api-key-here",
    "your-openai-api-key",
    "your-ai-api-key",
}


class DeepSeekService:
    """DeepSeek chat completion service using the OpenAI-compatible API."""
    
    def __init__(self, api_key=None, api_base=None, model=None):
        """
        初始化 DeepSeek 服务
        
        Args:
            api_key: API密钥，如果不提供则从配置读取
            api_base: API基础URL
            model: 使用的模型名称
        """
        # 延迟获取配置，避免在应用上下文外访问
        self.api_key = api_key
        self.api_base = api_base
        self.model = model
        self.provider = "DeepSeek"
        self.max_tokens = 2000
        self.temperature = 0.7
    
    def _get_config(self):
        """获取配置信息"""
        admin_config = {}
        try:
            from app.api.admin import load_ai_config
            admin_config = load_ai_config(include_secret=True)
        except Exception:
            admin_config = {}

        if not self.api_key:
            self.api_key = (
                admin_config.get('api_key')
                or current_app.config.get('AI_API_KEY')
                or current_app.config.get('OPENAI_API_KEY')
                or current_app.config.get('DEEPSEEK_API_KEY')
            )
        if not self.api_base:
            self.api_base = (
                admin_config.get('api_base')
                or current_app.config.get('AI_API_BASE')
                or current_app.config.get('OPENAI_API_BASE')
                or current_app.config.get('DEEPSEEK_API_BASE', DEEPSEEK_DEFAULT_API_BASE)
            )
        if not self.model:
            self.model = (
                admin_config.get('model')
                or current_app.config.get('AI_MODEL')
                or current_app.config.get('OPENAI_MODEL')
                or current_app.config.get('DEEPSEEK_MODEL', DEEPSEEK_DEFAULT_MODEL)
            )
        
        self.max_tokens = admin_config.get('max_tokens') or current_app.config.get('AI_MAX_TOKENS', 2000)
        self.temperature = admin_config.get('temperature') or current_app.config.get('AI_TEMPERATURE', 0.7)
        self.provider = admin_config.get('provider') or current_app.config.get('AI_PROVIDER', 'DeepSeek')

        self.api_base = self._normalize_api_base(self.api_base)
        self.model = self._normalize_model(self.model)
        self.api_key = (self.api_key or "").strip()

    @staticmethod
    def _normalize_api_base(api_base):
        api_base = (api_base or DEEPSEEK_DEFAULT_API_BASE).strip().rstrip('/')
        if api_base.endswith("/chat/completions"):
            api_base = api_base[: -len("/chat/completions")].rstrip("/")
        if api_base == "https://api.deepseek.com/v1":
            return DEEPSEEK_DEFAULT_API_BASE
        return api_base

    @staticmethod
    def _normalize_model(model):
        model = (model or DEEPSEEK_DEFAULT_MODEL).strip()
        if model in LEGACY_DEEPSEEK_MODELS:
            return DEEPSEEK_DEFAULT_MODEL
        return model

    @staticmethod
    def is_valid_api_key(api_key):
        key = (api_key or "").strip()
        return bool(key) and key not in PLACEHOLDER_API_KEYS

    def has_valid_api_key(self):
        self._get_config()
        return self.is_valid_api_key(self.api_key)

    def get_status(self):
        self._get_config()
        return {
            "provider": self.provider or "DeepSeek",
            "api_base": self.api_base,
            "model": self.model,
            "has_api_key": self.is_valid_api_key(self.api_key),
        }
    
    def chat_completion(self, messages, stream=False):
        """
        调用 DeepSeek Chat API
        
        Args:
            messages: 消息列表，格式 [{"role": "user", "content": "..."}]
            stream: 是否使用流式输出
        
        Returns:
            API 响应内容
        """
        # 获取配置
        self._get_config()
        
        if not self.is_valid_api_key(self.api_key):
            raise Exception("请先在管理员端或环境变量中配置大模型 API Key")
        
        url = f"{self.api_base}/chat/completions"
        
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}"
        }
        
        payload = {
            "model": self.model,
            "messages": messages,
            "max_tokens": self.max_tokens,
            "temperature": self.temperature,
            "stream": stream
        }
        
        try:
            response = requests.post(url, headers=headers, json=payload, timeout=60)
            response.raise_for_status()
            
            if stream:
                return response
            else:
                result = response.json()
                return result['choices'][0]['message']['content']
                
        except requests.exceptions.Timeout:
            raise Exception("AI 服务响应超时，请稍后重试")
        except requests.exceptions.HTTPError as e:
            detail = ""
            try:
                detail = response.json().get("error", {}).get("message") or response.text
            except Exception:
                detail = response.text
            if response.status_code == 401:
                raise Exception("API Key 无效，请检查大模型配置")
            elif response.status_code == 429:
                raise Exception("API 调用次数超限，请稍后重试")
            else:
                raise Exception(f"大模型接口调用失败: {response.status_code} {detail or str(e)}")
        except requests.exceptions.RequestException as e:
            current_app.logger.error(f"AI chat completion failed: {str(e)}")
            raise Exception(f"AI 服务暂时不可用: {str(e)}")
    
    def optimize_resume(self, resume_text):
        """简历优化"""
        system_prompt = """你是一位专业的简历优化顾问，拥有多年的HR和职业规划经验。
你的任务是分析用户的简历，并提供具体、可操作的优化建议。

请从以下几个维度分析：
1. 结构布局：简历的整体结构是否清晰合理
2. 内容质量：描述是否具体、量化，是否突出亮点
3. 关键词优化：是否包含行业关键词，是否符合ATS系统要求
4. 格式规范：格式是否专业、统一

请严格按照以下JSON格式返回（不要有任何其他文字）：
{
    "score": 85,
    "suggestions": [
        {
            "type": "structure",
            "title": "结构优化",
            "content": "具体建议内容"
        },
        {
            "type": "content",
            "title": "内容优化",
            "content": "具体建议内容"
        }
    ]
}

注意：
- 建议要具体、可操作
- 语言要专业但易懂
- 重点关注可量化的改进点
- 必须返回有效的JSON格式"""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"请帮我优化以下简历：\n\n{resume_text}"}
        ]
        
        try:
            response = self.chat_completion(messages)
            
            # 尝试提取JSON
            # 有时AI会在JSON前后加一些说明文字，需要提取出来
            import re
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                json_str = json_match.group()
                result = json.loads(json_str)
                return result
            else:
                # 如果没有找到JSON，返回默认格式
                return {
                    "score": 75,
                    "suggestions": [
                        {
                            "type": "general",
                            "title": "AI 分析结果",
                            "content": response
                        }
                    ]
                }
        except json.JSONDecodeError:
            # JSON解析失败，返回原始内容
            return {
                "score": 75,
                "suggestions": [
                    {
                        "type": "general",
                        "title": "优化建议",
                        "content": response
                    }
                ]
            }
        except Exception as e:
            raise e
    
    def match_jobs(self, user_profile, jobs_data):
        """岗位匹配"""
        system_prompt = """你是一位专业的职业规划顾问和岗位匹配专家。
你的任务是根据求职者的背景和技能，分析哪些岗位最适合他们。

请综合考虑：
1. 技能匹配度
2. 职业发展路径
3. 薪资期望
4. 地点偏好
5. 行业前景

请严格按照以下JSON格式返回（不要有任何其他文字）：
{
    "matched_jobs": [
        {
            "job_id": 1,
            "match_score": 95,
            "match_reasons": ["技能高度匹配", "薪资符合预期", "发展前景好"]
        }
    ]
}

注意：
- match_score 范围是 0-100
- 按匹配度从高到低排序
- 最多返回5个岗位
- 必须返回有效的JSON格式"""

        user_info = f"""
求职者信息：
{user_profile}

可选岗位：
{jobs_data}
"""
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_info}
        ]
        
        try:
            response = self.chat_completion(messages)
            
            # 提取JSON
            import re
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                json_str = json_match.group()
                result = json.loads(json_str)
                return result
            else:
                return {"matched_jobs": []}
        except:
            return {"matched_jobs": []}
    
    def career_advice(self, question, user_context=""):
        """职业规划建议"""
        system_prompt = """你是一位资深的职业规划导师，专注于帮助大学生和应届毕业生规划职业发展。

你的特点：
- 了解当前就业市场和行业趋势
- 能够提供实用、可操作的建议
- 语言亲切、鼓励性强
- 注重个人发展和长期规划

请提供：
1. 直接回答用户的问题
2. 给出3-5条具体建议
3. 推荐相关学习资源（如果适用）

回答要：
- 结构清晰
- 重点突出
- 鼓励积极
- 避免空洞的鸡汤
- 使用Markdown格式，让内容更易读"""

        user_message = question
        if user_context:
            user_message = f"背景信息：{user_context}\n\n问题：{question}"
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message}
        ]
        
        response = self.chat_completion(messages)
        return response
    
    def interview_practice(self, position, company="", user_background=""):
        """面试练习"""
        system_prompt = """你是一位经验丰富的面试官和面试培训师。

你的任务是：
1. 根据岗位生成5-8个常见面试问题
2. 为每个问题提供回答技巧
3. 给出参考答案示例

问题类型应包括：
- 自我介绍类
- 技术能力类
- 项目经验类
- 行为面试类
- 职业规划类

请严格按照以下JSON格式返回（不要有任何其他文字）：
{
    "questions": [
        {
            "question": "请简单介绍一下你自己",
            "tips": "建议从教育背景、项目经验、技能特长三个方面介绍",
            "sample_answer": "参考答案示例",
            "difficulty": "easy"
        }
    ]
}

注意：
- difficulty 可选值：easy, medium, hard
- 问题要有针对性
- 技巧要实用
- 必须返回有效的JSON格式"""

        context = f"岗位：{position}"
        if company:
            context += f"\n公司：{company}"
        if user_background:
            context += f"\n求职者背景：{user_background}"
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"请为以下岗位生成面试问题：\n{context}"}
        ]
        
        try:
            response = self.chat_completion(messages)
            
            # 提取JSON
            import re
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                json_str = json_match.group()
                result = json.loads(json_str)
                return result
            else:
                # 返回默认问题
                return self._get_default_questions()
        except:
            return self._get_default_questions()
    
    def _get_default_questions(self):
        """返回默认面试问题"""
        return {
            "questions": [
                {
                    "question": "请简单介绍一下你自己",
                    "tips": "建议从教育背景、项目经验、技能特长三个方面介绍，控制在2-3分钟",
                    "sample_answer": "我是东北大学计算机专业的学生，在校期间参与了多个项目开发，熟练掌握Python、Java等编程语言...",
                    "difficulty": "easy"
                },
                {
                    "question": "你最大的优势是什么？",
                    "tips": "结合具体事例说明，避免空洞的描述",
                    "sample_answer": "我的优势是学习能力强。比如在上学期的项目中，我用一周时间自学了Vue.js框架...",
                    "difficulty": "easy"
                },
                {
                    "question": "为什么选择我们公司？",
                    "tips": "提前了解公司业务和文化，展现你的诚意",
                    "sample_answer": "贵公司在行业内的技术实力和创新能力一直是我关注的...",
                    "difficulty": "medium"
                }
            ]
        }
    
    def analyze_job_description(self, job_description):
        """分析岗位描述，提取关键信息"""
        system_prompt = """你是一位专业的岗位分析师。
请分析岗位描述，提取关键信息：
1. 核心技能要求
2. 工作职责
3. 任职资格
4. 加分项

请严格按照以下JSON格式返回（不要有任何其他文字）：
{
    "core_skills": ["Python", "Flask", "MySQL"],
    "responsibilities": ["负责后端开发", "参与需求分析"],
    "qualifications": ["本科及以上学历", "2年以上工作经验"],
    "bonus_points": ["有大型项目经验", "熟悉微服务架构"]
}

必须返回有效的JSON格式"""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"请分析以下岗位描述：\n\n{job_description}"}
        ]
        
        try:
            response = self.chat_completion(messages)
            
            # 提取JSON
            import re
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                json_str = json_match.group()
                result = json.loads(json_str)
                return result
            else:
                return {
                    "core_skills": [],
                    "responsibilities": [],
                    "qualifications": [],
                    "bonus_points": []
                }
        except:
            return {
                "core_skills": [],
                "responsibilities": [],
                "qualifications": [],
                "bonus_points": []
            }
