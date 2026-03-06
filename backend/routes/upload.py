"""
图片上传路由 - 处理商品图片上传
"""
import os
import uuid
from datetime import datetime
from flask import Blueprint, request, send_from_directory
from werkzeug.utils import secure_filename
from models.database import Database
from utils.response import success_response, error_response
from utils.auth_utils import token_required

upload_bp = Blueprint('upload', __name__, url_prefix='/api/upload')

# 配置上传目录
UPLOAD_FOLDER = 'd:/uploads/products'  # 可以从数据库配置读取
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

# 确保上传目录存在
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


def allowed_file(filename):
    """检查文件扩展名是否允许"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def get_file_size(file):
    """获取文件大小"""
    file.seek(0, os.SEEK_END)
    size = file.tell()
    file.seek(0)
    return size


@upload_bp.route('/image', methods=['POST'])
@token_required
def upload_image():
    """
    上传单张图片
    返回图片URL路径
    """
    try:
        user_id = request.current_user['user_id']
        
        # 检查是否有文件
        if 'file' not in request.files:
            return error_response('没有文件被上传')
        
        file = request.files['file']
        
        # 检查文件名
        if file.filename == '':
            return error_response('没有选择文件')
        
        # 检查文件类型
        if not allowed_file(file.filename):
            return error_response(f'不支持的文件格式，仅支持: {", ".join(ALLOWED_EXTENSIONS)}')
        
        # 检查文件大小
        file_size = get_file_size(file)
        if file_size > MAX_FILE_SIZE:
            return error_response(f'文件大小超过限制（最大{MAX_FILE_SIZE // 1024 // 1024}MB）')
        
        # 生成唯一文件名
        original_filename = secure_filename(file.filename)
        file_extension = original_filename.rsplit('.', 1)[1].lower()
        saved_filename = f"{uuid.uuid4().hex}.{file_extension}"
        
        # 按日期创建子目录
        date_folder = datetime.now().strftime('%Y%m%d')
        upload_subfolder = os.path.join(UPLOAD_FOLDER, date_folder)
        os.makedirs(upload_subfolder, exist_ok=True)
        
        # 保存文件
        file_path = os.path.join(upload_subfolder, saved_filename)
        file.save(file_path)
        
        # 生成URL路径（用于前端访问）
        url_path = f"/uploads/products/{date_folder}/{saved_filename}"
        
        # 记录到数据库
        with Database.get_connection() as conn:
            cursor = conn.cursor()
            
            insert_sql = """
                INSERT INTO UploadedImages 
                (user_id, file_name, saved_name, file_path, file_size, mime_type, url_path)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """
            
            cursor.execute(insert_sql, (
                user_id,
                original_filename,
                saved_filename,
                file_path,
                file_size,
                file.content_type,
                url_path
            ))
            
            image_id = cursor.execute("SELECT @@IDENTITY AS id").fetchone().id
            conn.commit()
        
        return success_response({
            'image_id': image_id,
            'url': url_path,
            'file_name': original_filename,
            'file_size': file_size
        }, '图片上传成功')
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'上传失败: {str(e)}')


@upload_bp.route('/images', methods=['POST'])
@token_required
def upload_images():
    """
    上传多张图片
    返回图片URL数组
    """
    try:
        user_id = request.current_user['user_id']
        
        # 检查是否有文件
        if 'files' not in request.files:
            return error_response('没有文件被上传')
        
        files = request.files.getlist('files')
        
        if not files or len(files) == 0:
            return error_response('没有选择文件')
        
        # 限制单次上传数量
        if len(files) > 5:
            return error_response('单次最多上传5张图片')
        
        uploaded_images = []
        
        # 按日期创建子目录
        date_folder = datetime.now().strftime('%Y%m%d')
        upload_subfolder = os.path.join(UPLOAD_FOLDER, date_folder)
        os.makedirs(upload_subfolder, exist_ok=True)
        
        for file in files:
            # 检查文件名
            if file.filename == '':
                continue
            
            # 检查文件类型
            if not allowed_file(file.filename):
                continue
            
            # 检查文件大小
            file_size = get_file_size(file)
            if file_size > MAX_FILE_SIZE:
                continue
            
            # 生成唯一文件名
            original_filename = secure_filename(file.filename)
            file_extension = original_filename.rsplit('.', 1)[1].lower()
            saved_filename = f"{uuid.uuid4().hex}.{file_extension}"
            
            # 保存文件
            file_path = os.path.join(upload_subfolder, saved_filename)
            file.save(file_path)
            
            # 生成URL路径
            url_path = f"/uploads/products/{date_folder}/{saved_filename}"
            
            # 记录到数据库
            with Database.get_connection() as conn:
                cursor = conn.cursor()
                
                insert_sql = """
                    INSERT INTO UploadedImages 
                    (user_id, file_name, saved_name, file_path, file_size, mime_type, url_path)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """
                
                cursor.execute(insert_sql, (
                    user_id,
                    original_filename,
                    saved_filename,
                    file_path,
                    file_size,
                    file.content_type,
                    url_path
                ))
                
                image_id = cursor.execute("SELECT @@IDENTITY AS id").fetchone().id
                conn.commit()
            
            uploaded_images.append({
                'image_id': image_id,
                'url': url_path,
                'file_name': original_filename,
                'file_size': file_size
            })
        
        if len(uploaded_images) == 0:
            return error_response('没有成功上传任何图片')
        
        return success_response({
            'images': uploaded_images,
            'count': len(uploaded_images)
        }, f'成功上传{len(uploaded_images)}张图片')
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        return error_response(f'上传失败: {str(e)}')


@upload_bp.route('/products/<path:filename>', methods=['GET'])
def serve_image(filename):
    """
    提供图片访问服务
    URL格式: /api/upload/products/20231225/xxxxx.jpg
    """
    try:
        return send_from_directory(UPLOAD_FOLDER, filename)
    except Exception as e:
        return error_response(f'图片不存在: {str(e)}'), 404


@upload_bp.route('/images/<int:image_id>', methods=['DELETE'])
@token_required
def delete_image(image_id):
    """删除图片"""
    try:
        user_id = request.current_user['user_id']
        
        # 查询图片信息
        with Database.get_connection() as conn:
            cursor = conn.cursor()
            
            # 检查图片是否属于当前用户
            query = "SELECT file_path, user_id FROM UploadedImages WHERE image_id = ?"
            cursor.execute(query, (image_id,))
            image = cursor.fetchone()
            
            if not image:
                return error_response('图片不存在', 404)
            
            if image.user_id != user_id:
                return error_response('无权删除此图片', 403)
            
            # 标记为已删除
            update_sql = "UPDATE UploadedImages SET is_deleted = 1 WHERE image_id = ?"
            cursor.execute(update_sql, (image_id,))
            conn.commit()
            
            # 删除物理文件（可选，也可以定期批量清理）
            try:
                if os.path.exists(image.file_path):
                    os.remove(image.file_path)
            except Exception as e:
                print(f"删除文件失败: {str(e)}")
        
        return success_response(None, '图片删除成功')
    
    except Exception as e:
        return error_response(f'删除失败: {str(e)}')


@upload_bp.route('/config', methods=['GET'])
def get_upload_config():
    """获取上传配置（给前端使用）"""
    try:
        return success_response({
            'max_file_size': MAX_FILE_SIZE,
            'max_file_size_mb': MAX_FILE_SIZE // 1024 // 1024,
            'allowed_extensions': list(ALLOWED_EXTENSIONS),
            'max_images_per_upload': 5
        })
    except Exception as e:
        return error_response(f'获取配置失败: {str(e)}')
