import os
from datetime import timedelta


def _env(name, default=None):
    value = os.environ.get(name)
    if value is None:
        return default
    value = value.strip()
    return value if value else default


class Config:
    """基础配置"""
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-change-in-production'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'sqlite:///neuoffer.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Session配置
    PERMANENT_SESSION_LIFETIME = timedelta(days=7)
    
    # DeepSeek API 配置
    DEEPSEEK_API_KEY = _env('DEEPSEEK_API_KEY', '')
    DEEPSEEK_BASE_URL = _env('DEEPSEEK_BASE_URL', _env('DEEPSEEK_API_BASE', 'https://api.deepseek.com'))
    DEEPSEEK_API_BASE = DEEPSEEK_BASE_URL
    DEEPSEEK_DEFAULT_MODEL = _env('DEEPSEEK_DEFAULT_MODEL', _env('DEEPSEEK_MODEL', 'deepseek-v4-flash'))
    DEEPSEEK_PRO_MODEL = _env('DEEPSEEK_PRO_MODEL', 'deepseek-v4-pro')
    DEEPSEEK_MODEL = DEEPSEEK_DEFAULT_MODEL
    DEEPSEEK_TIMEOUT_MS = int(_env('DEEPSEEK_TIMEOUT_MS', '30000'))
    DEEPSEEK_MAX_RETRY = int(_env('DEEPSEEK_MAX_RETRY', '1'))
    OPENAI_API_KEY = _env('OPENAI_API_KEY', '')
    OPENAI_API_BASE = _env('OPENAI_API_BASE', 'https://api.openai.com/v1')
    OPENAI_MODEL = _env('OPENAI_MODEL', 'gpt-4o-mini')
    AI_PROVIDER = _env('AI_PROVIDER', 'DeepSeek')
    if _env('AI_API_KEY'):
        AI_API_KEY = _env('AI_API_KEY')
        AI_API_BASE = _env('AI_API_BASE', DEEPSEEK_API_BASE)
        AI_MODEL = _env('AI_MODEL', DEEPSEEK_MODEL)
    elif DEEPSEEK_API_KEY:
        AI_API_KEY = DEEPSEEK_API_KEY
        AI_API_BASE = _env('AI_API_BASE', DEEPSEEK_API_BASE)
        AI_MODEL = _env('AI_MODEL', DEEPSEEK_MODEL)
    elif OPENAI_API_KEY:
        AI_API_KEY = OPENAI_API_KEY
        AI_API_BASE = _env('AI_API_BASE', OPENAI_API_BASE)
        AI_MODEL = _env('AI_MODEL', OPENAI_MODEL)
    else:
        AI_API_KEY = ''
        AI_API_BASE = _env('AI_API_BASE', DEEPSEEK_API_BASE)
        AI_MODEL = _env('AI_MODEL', DEEPSEEK_MODEL)
    
    # AI 配置
    AI_MAX_TOKENS = int(_env('AI_MAX_TOKENS', '2000'))
    AI_TEMPERATURE = float(_env('AI_TEMPERATURE', '0.7'))

class DevelopmentConfig(Config):
    """开发环境配置"""
    DEBUG = True
    SQLALCHEMY_ECHO = False

class ProductionConfig(Config):
    """生产环境配置"""
    DEBUG = False
    SQLALCHEMY_ECHO = False

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
