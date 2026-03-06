"""
配置文件 - 数据库连接和应用配置
"""
import os


class Config:
    # Flask配置
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'your-secret-key-change-in-production'

    # 数据库配置 - Windows认证
    DB_DRIVER = '{ODBC Driver 17 for SQL Server}'
    DB_SERVER = 'localhost'  
    DB_NAME = 'SecondHandTradingDB'

    # Windows认证连接字符串
    DB_CONNECTION_STRING = (
        f'DRIVER={DB_DRIVER};'
        f'SERVER={DB_SERVER};'
        f'DATABASE={DB_NAME};'
        'Trusted_Connection=yes;'
    )

    # JWT配置
    JWT_SECRET_KEY = 'jwt-secret-key-change-in-production'
    JWT_EXPIRATION_HOURS = 24

    # 文件上传配置
    UPLOAD_FOLDER = 'uploads'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

    # 分页配置
    ITEMS_PER_PAGE = 20