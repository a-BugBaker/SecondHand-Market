"""
商品路由 - 商品发布、查询、搜索、收藏
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import token_required

products_bp = Blueprint('products', __name__, url_prefix='/api/products')


@products_bp.route('/search', methods=['GET'])
def search_products():
    """搜索商品（支持分页和筛选）"""
    try:
        keyword = request.args.get('keyword', '')
        category_id = request.args.get('category_id', type=int)
        min_price = request.args.get('min_price', type=float)
        max_price = request.args.get('max_price', type=float)
        condition = request.args.get('condition')
        campus = request.args.get('campus')
        sort_by = request.args.get('sort_by', 'created_at')
        sort_order = request.args.get('sort_order', 'DESC')
        page = request.args.get('page', 1, type=int)
        page_size = request.args.get('page_size', 20, type=int)

        # ✅ 修改：使用正确的方式调用存储过程
        with Database.get_connection() as conn:
            cursor = conn.cursor()

            sql = """
                        SET NOCOUNT ON;
                        DECLARE @total_count INT;
                        EXEC sp_SearchProducts 
                            @keyword=?, @category_id=?, @min_price=?, @max_price=?,
                            @condition=?, @campus=?, @sort_by=?, @sort_order=?,
                            @page_number=?, @page_size=?, @total_count=@total_count OUTPUT;
                        SELECT @total_count AS total_count;
                    """

            cursor.execute(sql, (
                keyword if keyword else None,
                category_id,
                min_price,
                max_price,
                condition,
                campus,
                sort_by,
                sort_order,
                page,
                page_size
            ))

            # 第一个结果集是商品列表
            columns = [column[0] for column in cursor.description]
            products = []
            for row in cursor.fetchall():
                products.append(dict(zip(columns, row)))

            # 移动到下一个结果集（总数）
            total = 0
            if cursor.nextset():
                total_row = cursor.fetchone()
                if total_row:
                    total = total_row.total_count

            return success_response({
                'products': products,
                'pagination': {
                    'page': page,
                    'page_size': page_size,
                    'total': total,
                    'total_pages': (total + page_size - 1) // page_size if total > 0 else 0
                }
            })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'搜索失败: {str(e)}')


@products_bp.route('/<int:product_id>', methods=['GET'])
def get_product_detail(product_id):
    """获取商品详情"""
    try:
        query = """
            SELECT * FROM vw_ProductDetails
            WHERE product_id = ?
        """
        product = Database.execute_query(query, (product_id,), fetch_one=True)

        if not product:
            return error_response('商品不存在', 404)

        # 增加浏览次数
        Database.execute_query(
            "UPDATE Products SET view_count = view_count + 1 WHERE product_id = ?",
            (product_id,),
            fetch_all=False
        )

        return success_response(product)

    except Exception as e:
        return error_response(f'获取商品详情失败: {str(e)}')


@products_bp.route('/publish', methods=['POST'])
@token_required
def publish_product():
    """发布商品"""
    try:
        data = request.json
        user_id = request.current_user['user_id']

        # ✅ 验证和清理输入数据
        category_id = data.get('category_id')
        title = data.get('title', '').strip()
        description = data.get('description', '').strip()
        price = data.get('price')
        condition = data.get('condition', '九成新')  # 确保有默认值
        main_image_url = data.get('main_image_url', '/images/default_product.png')
        campus = data.get('campus', '本部')
        location = data.get('location', '').strip()
        is_negotiable = data.get('is_negotiable', False)

        # ✅ 数据验证
        if not all([category_id, title, description, price, location]):
            return error_response('请填写所有必填字段')

        # ✅ 类型转换和验证
        try:
            category_id = int(category_id)
            price = float(price)
            # 确保 is_negotiable 是布尔值
            if isinstance(is_negotiable, str):
                is_negotiable = is_negotiable.lower() in ['true', '1', 'yes']
            else:
                is_negotiable = bool(is_negotiable)
        except (ValueError, TypeError) as e:
            return error_response(f'数据格式错误: {str(e)}')

        # ✅ 打印调试信息
        print(f"发布商品参数:")
        print(f"  user_id: {user_id} (type: {type(user_id)})")
        print(f"  category_id: {category_id} (type: {type(category_id)})")
        print(f"  title: {title} (type: {type(title)})")
        print(f"  description: {description} (type: {type(description)})")
        print(f"  price: {price} (type: {type(price)})")
        print(f"  condition: {condition} (type: {type(condition)})")
        print(f"  main_image_url: {main_image_url} (type: {type(main_image_url)})")
        print(f"  campus: {campus} (type: {type(campus)})")
        print(f"  location: {location} (type: {type(location)})")
        print(f"  is_negotiable: {is_negotiable} (type: {type(is_negotiable)})")

        with Database.get_connection() as conn:
            cursor = conn.cursor()

            sql = """
                SET NOCOUNT ON;
                DECLARE @result INT, @new_product_id INT;
                EXEC sp_PublishProduct
                    @user_id=?, 
                    @category_id=?, 
                    @title=?, 
                    @description=?,
                    @price=?, 
                    @condition=?, 
                    @main_image_url=?, 
                    @campus=?,
                    @location=?, 
                    @is_negotiable=?, 
                    @result=@result OUTPUT, 
                    @new_product_id=@new_product_id OUTPUT;
                SELECT @result AS result, @new_product_id AS new_product_id;
            """

            # ✅ 确保参数类型正确
            params = (
                int(user_id),  # INT
                int(category_id),  # INT
                str(title),  # NVARCHAR
                str(description),  # NVARCHAR
                float(price),  # DECIMAL
                str(condition),  # NVARCHAR - 这是第6个参数！
                str(main_image_url),  # NVARCHAR
                str(campus),  # NVARCHAR
                str(location),  # NVARCHAR
                bool(is_negotiable)  # BIT
            )

            cursor.execute(sql, params)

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
                return success_response({
                    'product_id': result_row.new_product_id
                }, '商品发布成功，等待审核')
            else:
                return error_response('商品发布失败')

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'发布失败: {str(e)}')
@products_bp.route('/my-products', methods=['GET'])
@token_required
def get_my_products():
    """获取我的商品"""
    try:
        user_id = request.current_user['user_id']
        status = request.args.get('status')

        query = """
            SELECT p.*, c.category_name
            FROM Products p
            INNER JOIN Categories c ON p.category_id = c.category_id
            WHERE p.user_id = ?
        """
        params = [user_id]

        if status:
            query += " AND p.status = ?"
            params.append(status)

        query += " ORDER BY p.created_at DESC"

        products = Database.execute_query(query, tuple(params))
        return success_response(products)

    except Exception as e:
        return error_response(f'获取商品列表失败: {str(e)}')


@products_bp.route('/<int:product_id>/status', methods=['PUT'])
@token_required
def update_product_status(product_id):
    """更新商品状态（下架/上架）"""
    try:
        user_id = request.current_user['user_id']
        data = request.json
        new_status = data.get('status')
        
        # 验证状态值
        valid_statuses = ['已上架', '已下架', '已售出']
        if new_status not in valid_statuses:
            return error_response(f'无效的状态值，允许的状态: {", ".join(valid_statuses)}')
        
        # 验证商品是否属于当前用户
        check_query = "SELECT user_id, status FROM Products WHERE product_id = ?"
        product = Database.execute_query(check_query, (product_id,), fetch_one=True)
        
        if not product:
            return error_response('商品不存在', 404)
        
        if product['user_id'] != user_id:
            return error_response('无权操作此商品', 403)
        
        # 更新商品状态
        update_query = "UPDATE Products SET status = ?, updated_at = GETDATE() WHERE product_id = ?"
        Database.execute_query(update_query, (new_status, product_id), fetch_all=False)
        
        status_messages = {
            '已下架': '商品已下架',
            '已上架': '商品已重新上架',
            '已售出': '商品已标记为售出'
        }
        
        return success_response({'product_id': product_id, 'status': new_status}, status_messages.get(new_status, '状态更新成功'))

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'操作失败: {str(e)}')


@products_bp.route('/<int:product_id>/favorite', methods=['POST'])
@token_required
def toggle_favorite(product_id):
    """收藏/取消收藏商品"""
    try:
        user_id = request.current_user['user_id']

        # 检查是否已收藏
        check_query = "SELECT favorite_id FROM Favorites WHERE user_id = ? AND product_id = ?"
        favorite = Database.execute_query(check_query, (user_id, product_id), fetch_one=True)

        if favorite:
            # 取消收藏
            Database.execute_query(
                "DELETE FROM Favorites WHERE favorite_id = ?",
                (favorite['favorite_id'],),
                fetch_all=False
            )
            return success_response({'is_favorite': False}, '已取消收藏')
        else:
            # 添加收藏
            Database.execute_query(
                "INSERT INTO Favorites (user_id, product_id) VALUES (?, ?)",
                (user_id, product_id),
                fetch_all=False
            )
            return success_response({'is_favorite': True}, '收藏成功')

    except Exception as e:
        return error_response(f'操作失败: {str(e)}')


@products_bp.route('/categories', methods=['GET'])
def get_categories():
    """获取商品分类"""
    try:
        query = """
            SELECT category_id, category_name, description, parent_id
            FROM Categories
            WHERE is_active = 1
            ORDER BY sort_order
        """
        categories = Database.execute_query(query)
        return success_response(categories)

    except Exception as e:
        return error_response(f'获取分类失败: {str(e)}')


@products_bp.route('/statistics', methods=['GET'])
def get_statistics():
    """获取公开的统计数据（首页使用）"""
    try:
        query = """
            SELECT 
                (SELECT COUNT(*) FROM Products WHERE status = '已上架') AS online_products,
                (SELECT COUNT(*) FROM Users) AS total_users,
                (SELECT COUNT(*) FROM Orders WHERE status = '已完成') AS completed_orders,
                (SELECT ISNULL(SUM(total_price), 0) FROM Orders WHERE status = '已完成') AS total_transaction_amount
        """

        result = Database.execute_query(query, fetch_one=True)

        return success_response({
            'online_products': result.get('online_products', 0),
            'total_users': result.get('total_users', 0),
            'completed_orders': result.get('completed_orders', 0),
            'total_transaction_amount': float(result.get('total_transaction_amount', 0))
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'获取统计数据失败: {str(e)}')