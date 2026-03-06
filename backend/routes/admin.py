"""
管理员路由 - 数据统计、商品审核、用户管理
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import admin_required

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')


@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def get_dashboard_stats():
    """获取管理员看板数据"""
    try:
        result = Database.execute_proc('sp_GetDashboardStatistics')
        return success_response(result[0] if result else {})

    except Exception as e:
        return error_response(f'获取统计数据失败: {str(e)}')


@admin_bp.route('/products/pending', methods=['GET'])
@admin_required
def get_pending_products():
    """获取待审核商品"""
    try:
        query = """
            SELECT p.*, u.nickname as seller_nickname, c.category_name
            FROM Products p
            INNER JOIN Users u ON p.user_id = u.user_id
            INNER JOIN Categories c ON p.category_id = c.category_id
            WHERE p.status = '待审核'
            ORDER BY p.created_at DESC
        """

        products = Database.execute_query(query)
        return success_response(products)

    except Exception as e:
        return error_response(f'获取待审核商品失败: {str(e)}')


@admin_bp.route('/products/<int:product_id>/audit', methods=['POST'])
@admin_required
def audit_product(product_id):
    """审核商品"""
    try:
        admin_id = request.current_user['user_id']
        data = request.json
        audit_result = data.get('audit_result')
        reject_reason = data.get('reject_reason')

        with Database.get_connection() as conn:
            cursor = conn.cursor()

            sql = """
                SET NOCOUNT ON;
                DECLARE @result INT;
                EXEC sp_AuditProduct
                    @admin_id=?, @product_id=?, @audit_result=?,
                    @reject_reason=?, @result=@result OUTPUT;
                SELECT @result AS result;
            """

            cursor.execute(sql, (admin_id, product_id, audit_result, reject_reason))

            # 处理多个结果集
            result_row = None
            while True:
                try:
                    result_row = cursor.fetchone()
                    if result_row:
                        break
                    if not cursor.nextset():
                        break
                except:
                    if not cursor.nextset():
                        break

            conn.commit()

            if result_row and result_row.result == 1:
                return success_response(None, '审核完成')
            else:
                return error_response('审核失败')

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'审核失败: {str(e)}')

@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    """获取用户列表"""
    try:
        keyword = request.args.get('keyword', '')
        status = request.args.get('status')

        query = "SELECT * FROM Users WHERE 1=1"
        params = []

        if keyword:
            query += " AND (username LIKE ? OR nickname LIKE ?)"
            params.extend([f'%{keyword}%', f'%{keyword}%'])

        if status:
            query += " AND account_status = ?"
            params.append(status)

        query += " ORDER BY created_at DESC"

        users = Database.execute_query(query, tuple(params) if params else None)
        return success_response(users)

    except Exception as e:
        return error_response(f'获取用户列表失败: {str(e)}')


@admin_bp.route('/users/<int:user_id>/status', methods=['PUT'])
@admin_required
def update_user_status(user_id):
    """更新用户状态（冻结/解冻）"""
    try:
        data = request.json
        new_status = data.get('status')  # '正常' 或 '冻结'

        query = "UPDATE Users SET account_status = ? WHERE user_id = ?"
        Database.execute_query(query, (new_status, user_id), fetch_all=False)

        return success_response(None, f'用户已{new_status}')

    except Exception as e:
        return error_response(f'操作失败: {str(e)}')


@admin_bp.route('/complaints', methods=['GET'])
@admin_required
def get_complaints():
    """获取投诉列表"""
    try:
        status = request.args.get('status', '待处理')

        query = """
            SELECT c.*, 
                   u1.nickname as complainant_nickname,
                   u2.nickname as defendant_nickname,
                   p.title as product_title
            FROM Complaints c
            INNER JOIN Users u1 ON c.complainant_id = u1.user_id
            LEFT JOIN Users u2 ON c.defendant_id = u2.user_id
            LEFT JOIN Products p ON c.product_id = p.product_id
            WHERE c.status = ?
            ORDER BY c.created_at DESC
        """

        complaints = Database.execute_query(query, (status,))
        return success_response(complaints)

    except Exception as e:
        return error_response(f'获取投诉列表失败: {str(e)}')


@admin_bp.route('/complaints/<int:complaint_id>/handle', methods=['POST'])
@admin_required
def handle_complaint(complaint_id):
    """处理投诉"""
    try:
        admin_id = request.current_user['user_id']
        data = request.json
        
        new_status = data.get('status')  # '已处理' 或 '已驳回'
        admin_reply = data.get('admin_reply')
        
        if not new_status or not admin_reply:
            return error_response('请填写处理结果和回复')
        
        query = """
            UPDATE Complaints 
            SET status = ?, admin_id = ?, admin_reply = ?, handled_at = GETDATE()
            WHERE complaint_id = ?
        """
        
        Database.execute_query(query, (new_status, admin_id, admin_reply, complaint_id), fetch_all=False)
        
        # 发送通知给投诉人
        notify_query = """
            INSERT INTO Notifications (user_id, type, title, content)
            SELECT complainant_id, '投诉处理', '您的投诉已处理', 
                   '您的投诉已被处理，处理结果：' + ?
            FROM Complaints WHERE complaint_id = ?
        """
        Database.execute_query(notify_query, (admin_reply, complaint_id), fetch_all=False)
        
        return success_response(None, '投诉处理完成')
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'处理失败: {str(e)}')