from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from config import config
from dotenv import load_dotenv
import os
from flask import request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

# 加载环境变量
load_dotenv()

# 创建扩展实例
db = SQLAlchemy()
login_manager = LoginManager()


def _env(name, default=None):
    value = os.getenv(name)
    if value is None:
        return default
    value = value.strip()
    return value if value else default

def create_app(config_name='default'):
    """应用工厂函数"""
    app = Flask(__name__)
    
    # 加载配置
    app.config.from_object(config[config_name])
    
    # 从环境变量加载敏感配置
    app.config['DEEPSEEK_API_KEY'] = _env('DEEPSEEK_API_KEY', app.config.get('DEEPSEEK_API_KEY', ''))
    app.config['DEEPSEEK_BASE_URL'] = _env(
        'DEEPSEEK_BASE_URL',
        _env('DEEPSEEK_API_BASE', app.config.get('DEEPSEEK_BASE_URL', app.config.get('DEEPSEEK_API_BASE', 'https://api.deepseek.com'))),
    )
    app.config['DEEPSEEK_API_BASE'] = app.config['DEEPSEEK_BASE_URL']
    app.config['DEEPSEEK_DEFAULT_MODEL'] = _env(
        'DEEPSEEK_DEFAULT_MODEL',
        _env('DEEPSEEK_MODEL', app.config.get('DEEPSEEK_DEFAULT_MODEL', app.config.get('DEEPSEEK_MODEL', 'deepseek-v4-flash'))),
    )
    app.config['DEEPSEEK_PRO_MODEL'] = _env('DEEPSEEK_PRO_MODEL', app.config.get('DEEPSEEK_PRO_MODEL', 'deepseek-v4-pro'))
    app.config['DEEPSEEK_MODEL'] = app.config['DEEPSEEK_DEFAULT_MODEL']
    app.config['DEEPSEEK_TIMEOUT_MS'] = int(_env('DEEPSEEK_TIMEOUT_MS', str(app.config.get('DEEPSEEK_TIMEOUT_MS', 30000))))
    app.config['DEEPSEEK_MAX_RETRY'] = int(_env('DEEPSEEK_MAX_RETRY', str(app.config.get('DEEPSEEK_MAX_RETRY', 1))))
    app.config['OPENAI_API_KEY'] = _env('OPENAI_API_KEY', app.config.get('OPENAI_API_KEY', ''))
    app.config['OPENAI_API_BASE'] = _env('OPENAI_API_BASE', app.config.get('OPENAI_API_BASE'))
    app.config['OPENAI_MODEL'] = _env('OPENAI_MODEL', app.config.get('OPENAI_MODEL'))
    app.config['AI_API_KEY'] = (
        _env('AI_API_KEY')
        or app.config.get('DEEPSEEK_API_KEY')
        or app.config.get('OPENAI_API_KEY')
        or app.config.get('AI_API_KEY', '')
    )
    app.config['AI_API_BASE'] = _env('AI_API_BASE', app.config.get('DEEPSEEK_BASE_URL') or app.config.get('AI_API_BASE'))
    app.config['AI_MODEL'] = _env('AI_MODEL', app.config.get('DEEPSEEK_DEFAULT_MODEL') or app.config.get('AI_MODEL'))
    app.config['AI_PROVIDER'] = _env('AI_PROVIDER', app.config.get('AI_PROVIDER') or 'DeepSeek')
    app.config['AI_MAX_TOKENS'] = int(_env('AI_MAX_TOKENS', str(app.config.get('AI_MAX_TOKENS', 2000))))
    app.config['AI_TEMPERATURE'] = float(_env('AI_TEMPERATURE', str(app.config.get('AI_TEMPERATURE', 0.7))))
    app.config['SECRET_KEY'] = _env('SECRET_KEY', app.config.get('SECRET_KEY'))
    if config_name != 'testing':
        app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv(
            'DATABASE_URL',
            app.config.get('SQLALCHEMY_DATABASE_URI'),
        )
    
    # 初始化扩展
    db.init_app(app)
    login_manager.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # 配置登录管理器
    login_manager.login_view = 'auth.login'
    login_manager.login_message = '请先登录'
    login_manager.login_message_category = 'warning'
    
    # 用户加载函数必须在这里定义
    from app.models import User
    
    @login_manager.user_loader
    def load_user(user_id):
        return User.query.get(int(user_id))
    
    # 在应用上下文中创建数据库表
    with app.app_context():
        db.create_all()
    
    # 注册蓝图
    from app.auth import auth_bp
    from app.main import main_bp
    from app.jobs import jobs_bp
    from app.applications import applications_bp
    from app.dashboard import dashboard_bp
    from app.ai import ai_bp
    from app.api import api_bp
    from app.api.ai_alias import api_alias_bp
    
    app.register_blueprint(auth_bp, url_prefix='/auth')
    app.register_blueprint(main_bp)
    app.register_blueprint(jobs_bp, url_prefix='/jobs')
    app.register_blueprint(applications_bp, url_prefix='/applications')
    app.register_blueprint(dashboard_bp, url_prefix='/dashboard')
    app.register_blueprint(ai_bp, url_prefix='/ai')
    app.register_blueprint(api_bp)
    app.register_blueprint(api_alias_bp)

    @app.errorhandler(HTTPException)
    def handle_api_http_error(exc):
        if request.path.startswith('/api/'):
            from app.api.responses import error
            return error(exc.description or exc.name, exc.code or 500)
        return exc

    @app.errorhandler(Exception)
    def handle_api_exception(exc):
        if request.path.startswith('/api/'):
            from app.api.responses import error
            app.logger.exception(exc)
            return error('服务器内部错误', 500)
        raise exc
    
    return app
