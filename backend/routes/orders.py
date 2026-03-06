"""
订单路由 - 创建订单、查询订单、订单操作
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import token_required

orders_bp = Blueprint('orders', __name__, url_prefix='/api/orders')


@orders_bp.route('/create', methods=['POST'])
@token_required
def create_order():
    """创建订单"""
    try:
        data = request.json
        buyer_id = request.current_user['user_id']
        product_id = data.get('product_id')

        with Database.get_connection() as conn:
            cursor = conn.cursor()

            sql = """
                SET NOCOUNT ON;
                DECLARE @result INT, @new_order_id INT;
                EXEC sp_CreateOrder
                    @product_id=?, @buyer_id=?, @delivery_address=?,
                    @buyer_note=?, @result=@result OUTPUT, @new_order_id=@new_order_id OUTPUT;
                SELECT @result AS result, @new_order_id AS new_order_id;
            """

            cursor.execute(sql, (
                product_id, buyer_id,
                data.get('delivery_address'),
                data.get('buyer_note')
            ))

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

            if result_row:
                result_value = result_row.result

                if result_value == 1:
                    return success_response({
                        'order_id': result_row.new_order_id
                    }, '订单创建成功')
                elif result_value == 0:
                    return error_response('商品不可购买')
                else:
                    return error_response('订单创建失败')
            else:
                return error_response('订单创建失败')

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'创建订单失败: {str(e)}')


@orders_bp.route('/my-orders', methods=['GET'])
@token_required
def get_my_orders():
    """获取我的订单"""
    try:
        user_id = request.current_user['user_id']
        order_type = request.args.get('type', 'buy')  # buy或sell
        status = request.args.get('status')

        if order_type == 'buy':
            query = "SELECT * FROM vw_OrderDetails WHERE buyer_id = ?"
        else:
            query = "SELECT * FROM vw_OrderDetails WHERE seller_id = ?"

        params = [user_id]

        if status:
            query += " AND status = ?"
            params.append(status)

        query += " ORDER BY created_at DESC"

        orders = Database.execute_query(query, tuple(params))
        return success_response(orders)

    except Exception as e:
        return error_response(f'获取订单列表失败: {str(e)}')


@orders_bp.route('/<int:order_id>', methods=['GET'])
@token_required
def get_order_detail(order_id):
    """获取订单详情"""
    try:
        user_id = request.current_user['user_id']

        query = """
            SELECT * FROM vw_OrderDetails
            WHERE order_id = ? AND (buyer_id = ? OR seller_id = ?)
        """
        order = Database.execute_query(query, (order_id, user_id, user_id), fetch_one=True)

        if not order:
            return error_response('订单不存在或无权访问', 404)

        return success_response(order)

    except Exception as e:
        return error_response(f'获取订单详情失败: {str(e)}')


@orders_bp.route('/<int:order_id>/status', methods=['PUT'])
@token_required
def update_order_status(order_id):
    """更新订单状态"""
    try:
        user_id = request.current_user['user_id']
        data = request.json
        new_status = data.get('status')

        # 验证用户权限
        order_query = "SELECT buyer_id, seller_id, status FROM Orders WHERE order_id = ?"
        order = Database.execute_query(order_query, (order_id,), fetch_one=True)

        if not order:
            return error_response('订单不存在', 404)

        if user_id not in [order['buyer_id'], order['seller_id']]:
            return error_response('无权操作此订单', 403)

        # 更新订单状态
        update_query = "UPDATE Orders SET status = ? WHERE order_id = ?"
        Database.execute_query(update_query, (new_status, order_id), fetch_all=False)

        return success_response(None, '订单状态更新成功')

    except Exception as e:
        return error_response(f'更新失败: {str(e)}')


@orders_bp.route('/<int:order_id>/review', methods=['POST'])
@token_required
def submit_review(order_id):
    """提交订单评价"""
    try:
        user_id = request.current_user['user_id']
        data = request.json

        # 判断评价人角色
        order_query = "SELECT buyer_id, seller_id FROM Orders WHERE order_id = ?"
        order = Database.execute_query(order_query, (order_id,), fetch_one=True)

        if not order:
            return error_response('订单不存在', 404)

        if user_id == order['buyer_id']:
            reviewer_role = '买家'
        elif user_id == order['seller_id']:
            reviewer_role = '卖家'
        else:
            return error_response('无权评价此订单', 403)

        with Database.get_connection() as conn:
            cursor = conn.cursor()

            sql = """
                SET NOCOUNT ON;
                DECLARE @result INT;
                EXEC sp_CompleteOrderWithReview
                    @order_id=?, @reviewer_id=?, @reviewer_role=?,
                    @rating=?, @comment=?, @result=@result OUTPUT;
                SELECT @result AS result;
            """

            cursor.execute(sql, (
                order_id, user_id, reviewer_role,
                data.get('rating'), data.get('comment')
            ))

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
                return success_response(None, '评价提交成功')
            else:
                return error_response('评价失败')

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'评价失败: {str(e)}')