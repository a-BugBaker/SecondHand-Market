"""
Flask主应用 - 高校二手物品交易系统后端
"""
from flask import Flask
from flask_cors import CORS
from config import Config
from utils.auth_utils import hash_password

# 导入路由
from routes.auth import auth_bp
from routes.products import products_bp
from routes.orders import orders_bp
from routes.notifications import notifications_bp
from routes.wantads import wantads_bp
from routes.admin import admin_bp
from routes.upload import upload_bp
from routes.complaints import complaints_bp


def create_app():
    """创建Flask应用"""
    app = Flask(__name__)
    app.config.from_object(Config)


    app.url_map.strict_slashes = False

    # 启用CORS（允许前端跨域请求）
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:3000"],  # React开发服务器地址
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })

    # 注册路由
    app.register_blueprint(auth_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(wantads_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(complaints_bp)

    # 健康检查端点
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return {'status': 'ok', 'message': '服务正常运行'}, 200

    # 错误处理
    @app.errorhandler(404)
    def not_found(error):
        return {'success': False, 'message': '接口不存在'}, 404

    @app.errorhandler(500)
    def internal_error(error):
        return {'success': False, 'message': '服务器内部错误'}, 500

    return app


if __name__ == '__main__':
    app = create_app()
    print('=' * 60)
    print('🚀 高校二手物品交易系统后端服务启动')
    print('=' * 60)
    print('📍 服务地址: http://localhost:5000')
    print('📍 API文档: http://localhost:5000/api/')
    print('=' * 60)

    app.run(debug=True, host='0.0.0.0', port=5000)

