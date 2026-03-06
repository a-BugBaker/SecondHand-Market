"""
投诉路由 - 用户提交投诉
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import token_required

complaints_bp = Blueprint('complaints', __name__, url_prefix='/api/complaints')


@complaints_bp.route('/submit', methods=['POST'])
@token_required
def submit_complaint():
    """提交投诉"""
    try:
        user_id = request.current_user['user_id']
        data = request.json
        
        complaint_type = data.get('complaint_type')
        reason = data.get('reason')
        defendant_id = data.get('defendant_id')  # 被投诉人ID（可选）
        product_id = data.get('product_id')      # 相关商品ID（可选）
        proof_image_url = data.get('proof_image_url')  # 证据图片（可选）
        
        if not complaint_type or not reason:
            return error_response('请填写投诉类型和投诉理由')
        
        # 不能投诉自己
        if defendant_id and int(defendant_id) == user_id:
            return error_response('不能投诉自己')
        
        query = """
            INSERT INTO Complaints (complainant_id, defendant_id, product_id, complaint_type, reason, proof_image_url)
            VALUES (?, ?, ?, ?, ?, ?)
        """
        
        Database.execute_query(
            query, 
            (user_id, defendant_id, product_id, complaint_type, reason, proof_image_url),
            fetch_all=False
        )
        
        return success_response(None, '投诉已提交，我们将尽快处理')
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'提交投诉失败: {str(e)}')


@complaints_bp.route('/my', methods=['GET'])
@token_required
def get_my_complaints():
    """获取我的投诉记录"""
    try:
        user_id = request.current_user['user_id']
        
        query = """
            SELECT c.*, 
                   u.nickname as defendant_nickname,
                   p.title as product_title
            FROM Complaints c
            LEFT JOIN Users u ON c.defendant_id = u.user_id
            LEFT JOIN Products p ON c.product_id = p.product_id
            WHERE c.complainant_id = ?
            ORDER BY c.created_at DESC
        """
        
        complaints = Database.execute_query(query, (user_id,))
        return success_response(complaints)
        
    except Exception as e:
        return error_response(f'获取投诉记录失败: {str(e)}')
