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

def create_app(config_name='default'):
    """应用工厂函数"""
    app = Flask(__name__)
    
    # 加载配置
    app.config.from_object(config[config_name])
    
    # 从环境变量加载敏感配置
    app.config['DEEPSEEK_API_KEY'] = os.getenv('DEEPSEEK_API_KEY', 'your-deepseek-api-key-here')
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', app.config.get('SECRET_KEY'))
    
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
    
    app.register_blueprint(auth_bp, url_prefix='/auth')
    app.register_blueprint(main_bp)
    app.register_blueprint(jobs_bp, url_prefix='/jobs')
    app.register_blueprint(applications_bp, url_prefix='/applications')
    app.register_blueprint(dashboard_bp, url_prefix='/dashboard')
    app.register_blueprint(ai_bp, url_prefix='/ai')
    app.register_blueprint(api_bp)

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
