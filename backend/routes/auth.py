"""
认证路由 - 登录、注册
"""
from flask import Blueprint, request
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import hash_password, generate_token
import pyodbc

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/register', methods=['POST'])
def register():
    """用户注册"""
    try:
        data = request.json
        username = data.get('username')
        password = data.get('password')
        nickname = data.get('nickname')
        contact_info = data.get('contact_info')
        student_id = data.get('student_id')

        # 验证必填字段
        if not all([username, password, nickname, contact_info]):
            return error_response('请填写所有必填字段')

        # 调用存储过程注册
        with Database.get_connection() as conn:
            cursor = conn.cursor()

            # ✅ 使用 SET NOCOUNT ON 并正确获取输出参数
            sql = """
                SET NOCOUNT ON;
                DECLARE @result INT, @new_user_id INT;
                EXEC sp_RegisterUser 
                    @username=?, 
                    @password=?, 
                    @nickname=?, 
                    @contact_info=?, 
                    @student_id=?, 
                    @result=@result OUTPUT, 
                    @new_user_id=@new_user_id OUTPUT;
                SELECT @result AS result, @new_user_id AS new_user_id;
            """

            cursor.execute(sql, (username, password, nickname, contact_info, student_id))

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
                user_id_value = result_row.new_user_id

                if result_value == 1:
                    # 生成Token
                    token = generate_token(user_id_value, username)
                    return success_response({
                        'user_id': user_id_value,
                        'username': username,
                        'nickname': nickname,
                        'token': token
                    }, '注册成功')
                elif result_value == 0:
                    return error_response('用户名已存在')
                else:
                    return error_response('注册失败')
            else:
                return error_response('注册失败：无法获取返回结果')

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'注册失败: {str(e)}')

@auth_bp.route('/login', methods=['POST'])
def login():
    """用户登录"""
    try:
        data = request.json
        username = data.get('username')
        password = data.get('password')

        if not all([username, password]):
            return error_response('请输入用户名和密码')

        # 调用存储过程登录
        with Database.get_connection() as conn:
            cursor = conn.cursor()

            # ✅ 使用 SET NOCOUNT ON
            sql = """
                SET NOCOUNT ON;
                DECLARE @login_success BIT, @user_id INT, @account_status NVARCHAR(20);
                EXEC sp_UserLogin 
                    @username=?, 
                    @password=?, 
                    @login_success=@login_success OUTPUT, 
                    @user_id=@user_id OUTPUT, 
                    @account_status=@account_status OUTPUT;
                SELECT @login_success AS login_success, @user_id AS user_id, @account_status AS account_status;
            """

            cursor.execute(sql, (username, password))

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

            if result_row and result_row.login_success:
                user_id_value = result_row.user_id

                # 获取用户详细信息（包含统计数据）
                cursor.execute(
                    """SELECT u.user_id, u.username, u.nickname, u.avatar, u.contact_info, u.student_id,
                              u.reputation_score, u.certification_status, u.account_status,
                              u.good_review_count, u.bad_review_count, u.created_at,
                              (SELECT COUNT(*) FROM Products WHERE user_id = u.user_id) AS product_count,
                              (SELECT COUNT(*) FROM Favorites WHERE user_id = u.user_id) AS favorite_count
                       FROM Users u WHERE u.user_id=?""",
                    (user_id_value,)
                )
                user_info = cursor.fetchone()

                if user_info:
                    token = generate_token(user_id_value, username)
                    return success_response({
                        'user_id': user_info.user_id,
                        'username': user_info.username,
                        'nickname': user_info.nickname,
                        'avatar': user_info.avatar,
                        'contact_info': user_info.contact_info,
                        'student_id': user_info.student_id,
                        'reputation_score': float(user_info.reputation_score) if user_info.reputation_score else 100.0,
                        'certification_status': user_info.certification_status,
                        'account_status': user_info.account_status,
                        'good_review_count': user_info.good_review_count or 0,
                        'bad_review_count': user_info.bad_review_count or 0,
                        'product_count': user_info.product_count or 0,
                        'favorite_count': user_info.favorite_count or 0,
                        'created_at': str(user_info.created_at) if user_info.created_at else None,
                        'token': token
                    }, '登录成功')
            else:
                if result_row and result_row.account_status == '冻结':
                    return error_response('账号已被冻结', 403)
                else:
                    return error_response('用户名或密码错误', 401)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'登录失败: {str(e)}')

@auth_bp.route('/admin/login', methods=['POST'])
def admin_login():
    """管理员登录"""
    try:
        data = request.json
        username = data.get('username')
        password = data.get('password')

        if not all([username, password]):
            return error_response('请输入用户名和密码')

        password_hash = hash_password(password)

        query = """
            SELECT admin_id, username, nickname, role
            FROM Admins
            WHERE username = ? AND password_hash = ?
        """

        admin = Database.execute_query(query, (username, password_hash), fetch_one=True)

        if admin:
            # 更新最后登录时间
            update_query = "UPDATE Admins SET last_login = GETDATE() WHERE admin_id = ?"
            Database.execute_query(update_query, (admin['admin_id'],), fetch_all=False)

            token = generate_token(admin['admin_id'], username, role='admin')
            return success_response({
                'admin_id': admin['admin_id'],
                'username': admin['username'],
                'nickname': admin['nickname'],
                'role': admin['role'],
                'token': token
            }, '登录成功')
        else:
            return error_response('用户名或密码错误', 401)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'登录失败: {str(e)}')