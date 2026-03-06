"""
认证工具 - JWT Token生成和验证
"""
import jwt
import hashlib
from datetime import datetime, timedelta
from functools import wraps
from flask import request
from config import Config
from utils.response import error_response


def hash_password(password):
    """密码加密（SHA-256）"""
    salt = 'SALT_STRING'
    return hashlib.sha256((password + salt).encode()).hexdigest()


def generate_token(user_id, username, role='user'):
    """生成JWT Token"""
    payload = {
        'user_id': user_id,
        'username': username,
        'role': role,
        'exp': datetime.utcnow() + timedelta(hours=Config.JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm='HS256')


def decode_token(token):
    """解码JWT Token"""
    try:
        return jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def token_required(f):
    """Token验证装饰器"""

    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')

        if not token:
            return error_response('缺少认证Token', 401)

        try:
            # 去除 "Bearer " 前缀
            if token.startswith('Bearer '):
                token = token[7:]

            payload = decode_token(token)
            if not payload:
                return error_response('Token无效或已过期', 401)

            # 将用户信息添加到请求上下文
            request.current_user = payload

        except Exception as e:
            return error_response(f'Token验证失败: {str(e)}', 401)

        return f(*args, **kwargs)

    return decorated


def admin_required(f):
    """管理员权限验证装饰器"""

    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')

        if not token:
            return error_response('缺少认证Token', 401)

        try:
            if token.startswith('Bearer '):
                token = token[7:]

            payload = decode_token(token)
            if not payload:
                return error_response('Token无效或已过期', 401)

            if payload.get('role') != 'admin':
                return error_response('需要管理员权限', 403)

            request.current_user = payload

        except Exception as e:
            return error_response(f'Token验证失败: {str(e)}', 401)

        return f(*args, **kwargs)

    return decorated