"""
通知路由 - 获取通知、标记已读
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import token_required

notifications_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')


@notifications_bp.route('', methods=['GET'])
@token_required
def get_notifications():
    """获取通知列表"""
    try:
        user_id = request.current_user['user_id']
        is_read = request.args.get('is_read', type=int)
        page = request.args.get('page', 1, type=int)
        page_size = request.args.get('page_size', 20, type=int)

        query = "SELECT * FROM Notifications WHERE user_id = ?"
        params = [user_id]

        if is_read is not None:
            query += " AND is_read = ?"
            params.append(is_read)

        query += " ORDER BY created_at DESC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY"
        params.extend([(page - 1) * page_size, page_size])

        notifications = Database.execute_query(query, tuple(params))

        # 获取未读数量
        unread_count_query = "SELECT COUNT(*) as count FROM Notifications WHERE user_id = ? AND is_read = 0"
        unread_count = Database.execute_query(unread_count_query, (user_id,), fetch_one=True)

        return success_response({
            'notifications': notifications,
            'unread_count': unread_count['count'] if unread_count else 0
        })

    except Exception as e:
        return error_response(f'获取通知失败: {str(e)}')


@notifications_bp.route('/<int:notification_id>/read', methods=['PUT'])
@token_required
def mark_as_read(notification_id):
    """标记通知为已读"""
    try:
        user_id = request.current_user['user_id']

        query = """
            UPDATE Notifications 
            SET is_read = 1, read_at = GETDATE()
            WHERE notification_id = ? AND user_id = ?
        """
        Database.execute_query(query, (notification_id, user_id), fetch_all=False)

        return success_response(None, '已标记为已读')

    except Exception as e:
        return error_response(f'操作失败: {str(e)}')


@notifications_bp.route('/read-all', methods=['PUT'])
@token_required
def mark_all_as_read():
    """标记所有通知为已读"""
    try:
        user_id = request.current_user['user_id']

        query = """
            UPDATE Notifications 
            SET is_read = 1, read_at = GETDATE()
            WHERE user_id = ? AND is_read = 0
        """
        Database.execute_query(query, (user_id,), fetch_all=False)

        return success_response(None, '所有通知已标记为已读')

    except Exception as e:
        return error_response(f'操作失败: {str(e)}')