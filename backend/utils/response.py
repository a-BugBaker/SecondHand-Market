"""
API响应格式化工具
"""
from flask import jsonify
from datetime import datetime, date


def success_response(data=None, message="操作成功", code=200):
    """成功响应"""
    return jsonify({
        'success': True,
        'code': code,
        'message': message,
        'data': serialize_data(data),
        'timestamp': datetime.now().isoformat()
    }), code


def error_response(message="操作失败", code=400, errors=None):
    """错误响应"""
    return jsonify({
        'success': False,
        'code': code,
        'message': message,
        'errors': errors,
        'timestamp': datetime.now().isoformat()
    }), code


def serialize_data(data):
    """序列化数据（处理datetime等特殊类型）"""
    if data is None:
        return None

    if isinstance(data, list):
        return [serialize_data(item) for item in data]

    if isinstance(data, dict):
        return {key: serialize_data(value) for key, value in data.items()}

    if isinstance(data, (datetime, date)):
        return data.isoformat()

    return data