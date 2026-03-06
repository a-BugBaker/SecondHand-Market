"""
求购路由 - 发布求购、查询求购
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import token_required

wantads_bp = Blueprint('wantads', __name__, url_prefix='/api/wantads')


@wantads_bp.route('/', methods=['GET'])
def get_wantads():
    """获取求购列表"""
    try:
        status = request.args.get('status', '求购中')
        page = request.args.get('page', 1, type=int)
        page_size = request.args.get('page_size', 20, type=int)

        query = """
            SELECT w.*, u.nickname, u.avatar, c.category_name
            FROM WantAds w
            INNER JOIN Users u ON w.user_id = u.user_id
            LEFT JOIN Categories c ON w.category_id = c.category_id
            WHERE w.status = ?
            ORDER BY w.created_at DESC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        """

        wantads = Database.execute_query(
            query,
            (status, (page - 1) * page_size, page_size)
        )

        return success_response(wantads)

    except Exception as e:
        return error_response(f'获取求购列表失败: {str(e)}')


@wantads_bp.route('/publish', methods=['POST'])
@token_required
def publish_wantad():
    """发布求购信息"""
    try:
        user_id = request.current_user['user_id']
        data = request.json

        query = """
            INSERT INTO WantAds (user_id, title, description, desired_price, category_id, status)
            VALUES (?, ?, ?, ?, ?, '求购中')
        """

        Database.execute_query(
            query,
            (
                user_id,
                data.get('title'),
                data.get('description'),
                data.get('desired_price'),
                data.get('category_id')
            ),
            fetch_all=False
        )

        return success_response(None, '求购信息发布成功')

    except Exception as e:
        return error_response(f'发布失败: {str(e)}')


@wantads_bp.route('/my-wantads', methods=['GET'])
@token_required
def get_my_wantads():
    """获取我的求购"""
    try:
        user_id = request.current_user['user_id']

        query = """
            SELECT w.*, c.category_name
            FROM WantAds w
            LEFT JOIN Categories c ON w.category_id = c.category_id
            WHERE w.user_id = ?
            ORDER BY w.created_at DESC
        """

        wantads = Database.execute_query(query, (user_id,))
        return success_response(wantads)

    except Exception as e:
        return error_response(f'获取求购列表失败: {str(e)}')