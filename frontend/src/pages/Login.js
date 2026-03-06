/**
 * 登录页面
 */
import React, { useState } from 'react';
import { Form, Input, Button, Card, Tabs, message, Divider } from 'antd';
import { UserOutlined, LockOutlined, SafetyOutlined } from '@ant-design/icons';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/axios';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('user');

  // 用户登录
  const handleUserLogin = async (values) => {
    setLoading(true);
    try {
      const res = await api.auth.login(values);
      if (res.success) {
        message.success('登录成功');
        login(res.data, res.data.token);
        navigate('/');
      }
    } catch (error) {
      console.error('登录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 管理员登录
  const handleAdminLogin = async (values) => {
    setLoading(true);
    try {
      const res = await api.auth.adminLogin(values);
      if (res.success) {
        message.success('管理员登录成功');
        login(res.data, res.data.token);
        navigate('/admin');
      }
    } catch (error) {
      console.error('登录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabItems = [
    {
      key: 'user',
      label: (
        <span>
          <UserOutlined />
          用户登录
        </span>
      ),
      children: (
        <Form
          name="user-login"
          onFinish={handleUserLogin}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              登录
            </Button>
          </Form.Item>

          <div className="login-footer">
            <span>还没有账号？</span>
            <Link to="/register">立即注册</Link>
          </div>
        </Form>
      ),
    },
    {
      key: 'admin',
      label: (
        <span>
          <SafetyOutlined />
          管理员登录
        </span>
      ),
      children: (
        <Form
          name="admin-login"
          onFinish={handleAdminLogin}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入管理员用户名' }]}
          >
            <Input prefix={<SafetyOutlined />} placeholder="管理员用户名" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              管理员登录
            </Button>
          </Form.Item>

          <div className="login-tips">
            <p>💡 测试账号: admin / admin123</p>
          </div>
        </Form>
      ),
    },
  ];

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-left">
          <div className="login-branding">
            <h1>🛒 校园二手交易平台</h1>
            <p>让闲置物品流动起来</p>
            <div className="login-features">
              <div className="feature-item">
                <span className="feature-icon">✅</span>
                <span>学生实名认证</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">⚡</span>
                <span>快速便捷交易</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">🔒</span>
                <span>安全可靠保障</span>
              </div>
            </div>
          </div>
        </div>

        <div className="login-right">
          <Card className="login-card">
            <h2 className="login-title">欢迎回来</h2>
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={tabItems}
              centered
            />
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Login;