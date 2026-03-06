"""
数据库连接模块
"""
import pyodbc
from config import Config
from contextlib import contextmanager


class Database:
    """数据库操作类"""

    @staticmethod
    @contextmanager
    def get_connection():
        """获取数据库连接（上下文管理器）"""
        conn = None
        try:
            conn = pyodbc.connect(Config.DB_CONNECTION_STRING)
            yield conn
        except pyodbc.Error as e:
            print(f"数据库连接错误: {e}")
            raise
        finally:
            if conn:
                conn.close()

    @staticmethod
    def execute_query(query, params=None, fetch_one=False, fetch_all=True):
        """
        执行查询
        :param query: SQL查询语句
        :param params: 参数元组
        :param fetch_one: 是否只返回一条记录
        :param fetch_all: 是否返回所有记录
        :return: 查询结果
        """
        with Database.get_connection() as conn:
            cursor = conn.cursor()

            if params:
                cursor.execute(query, params)
            else:
                cursor.execute(query)

            if fetch_one:
                result = cursor.fetchone()
                return dict(zip([column[0] for column in cursor.description], result)) if result else None
            elif fetch_all:
                columns = [column[0] for column in cursor.description]
                results = cursor.fetchall()
                return [dict(zip(columns, row)) for row in results]
            else:
                conn.commit()
                return cursor.rowcount

    @staticmethod
    def execute_proc(proc_name, params=None):
        """
        执行存储过程
        :param proc_name: 存储过程名称
        :param params: 参数字典
        :return: 输出参数和结果集
        """
        with Database.get_connection() as conn:
            cursor = conn.cursor()

            # 构建存储过程调用
            if params:
                param_placeholders = ', '.join([f'@{k}=?' for k in params.keys()])
                sql = f"EXEC {proc_name} {param_placeholders}"
                cursor.execute(sql, list(params.values()))
            else:
                cursor.execute(f"EXEC {proc_name}")

            # 获取结果集
            results = []
            if cursor.description:
                columns = [column[0] for column in cursor.description]
                rows = cursor.fetchall()
                results = [dict(zip(columns, row)) for row in rows]

            conn.commit()
            return results

    @staticmethod
    def call_proc_with_output(proc_name, input_params, output_params):
        """
        调用带输出参数的存储过程
        :param proc_name: 存储过程名称
        :param input_params: 输入参数字典
        :param output_params: 输出参数列表 [(name, type), ...]
        :return: 输出参数字典
        """
        with Database.get_connection() as conn:
            cursor = conn.cursor()

            # 构建参数
            all_params = []
            placeholders = []

            # 输入参数
            for key, value in input_params.items():
                placeholders.append(f'@{key}=?')
                all_params.append(value)

            # 输出参数
            output_vars = []
            for param_name, param_type in output_params:
                placeholders.append(f'@{param_name}=? OUTPUT')
                out_var = cursor.var(param_type)
                all_params.append(out_var)
                output_vars.append((param_name, out_var))

            # 执行存储过程
            sql = f"EXEC {proc_name} {', '.join(placeholders)}"
            cursor.execute(sql, all_params)
            conn.commit()

            # 返回输出参数
            output_result = {}
            for param_name, out_var in output_vars:
                output_result[param_name] = out_var.getvalue()

            return output_result