/**
 * 布局组件 - 包含Header和Footer
 */
import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import {
  Layout as AntLayout,
  Menu,
  Button,
  Badge,
  Avatar,
  Dropdown,
  Input,
  Space,
} from 'antd';
import {
  HomeOutlined,
  ShoppingOutlined,
  PlusCircleOutlined,
  ShoppingCartOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  DashboardOutlined,
  SearchOutlined,
  HeartOutlined,
} from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import './Layout.css';

const { Header, Content, Footer } = AntLayout;
const { Search } = Input;

const Layout = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, logout, unreadNotificationCount } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearch = (value) => {
    if (value.trim()) {
      navigate(`/products?keyword=${encodeURIComponent(value)}`);
    }
  };

  // 用户菜单
  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/profile'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
      danger: true,
    },
  ];

  // 如果是管理员，添加后台管理选项；否则添加我的商品和订单选项
  if (isAdmin) {
    // 管理员菜单：只显示管理后台
    userMenuItems.splice(1, 0, {
      key: 'admin',
      icon: <DashboardOutlined />,
      label: '管理后台',
      onClick: () => navigate('/admin'),
    });
  } else {
    // 普通用户菜单：显示我的商品和我的订单
    userMenuItems.splice(1, 0, 
      {
        key: 'my-products',
        icon: <ShoppingOutlined />,
        label: '我的商品',
        onClick: () => navigate('/my-products'),
      },
      {
        key: 'my-orders',
        icon: <ShoppingCartOutlined />,
        label: '我的订单',
        onClick: () => navigate('/my-orders'),
      }
    );
  }

  return (
    <AntLayout className="layout">
      {/* 顶部导航栏 */}
      <Header className="header">
        <div className="header-container">
          {/* Logo */}
          <div className="logo" onClick={() => navigate('/')}>
            <ShoppingOutlined style={{ fontSize: '24px', marginRight: '8px' }} />
            <span>校园二手交易</span>
          </div>

          {/* 搜索框 */}
          <div className="search-bar">
            <Search
              placeholder="搜索商品..."
              allowClear
              enterButton={<SearchOutlined />}
              size="large"
              onSearch={handleSearch}
            />
          </div>

          {/* 右侧菜单 */}
          <div className="header-actions">
            <Space size="large">
              <Link to="/products">
                <Button type="text" icon={<ShoppingOutlined />}>
                  商品广场
                </Button>
              </Link>

              <Link to="/wantads">
                <Button type="text" icon={<HeartOutlined />}>
                  求购广场
                </Button>
              </Link>

              {isAuthenticated ? (
                <>
                  <Link to="/publish">
                    <Button type="primary" icon={<PlusCircleOutlined />}>
                      发布商品
                    </Button>
                  </Link>

                  <Badge count={unreadNotificationCount} offset={[10, 0]}>
                    <Button
                      type="text"
                      icon={<BellOutlined style={{ fontSize: '18px' }} />}
                      onClick={() => navigate('/notifications')}
                    />
                  </Badge>

                  <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                    <div className="user-avatar">
                      <Avatar
                        src={user?.avatar}
                        icon={<UserOutlined />}
                        style={{ cursor: 'pointer' }}
                      />
                      <span className="user-nickname">{user?.nickname}</span>
                    </div>
                  </Dropdown>
                </>
              ) : (
                <Space>
                  <Button onClick={() => navigate('/login')}>登录</Button>
                  <Button type="primary" onClick={() => navigate('/register')}>
                    注册
                  </Button>
                </Space>
              )}
            </Space>
          </div>
        </div>
      </Header>

      {/* 主内容区 */}
      <Content className="content">
        <Outlet />
      </Content>

      {/* 底部 */}
      <Footer className="footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4>关于我们</h4>
            <p>校园二手交易平台致力于为在校学生提供安全、便捷的二手物品交易服务。</p>
          </div>
          <div className="footer-section">
            <h4>联系方式</h4>
            <p>邮箱: support@campus-trade.com</p>
            <p>客服电话: 400-123-4567</p>
          </div>
          <div className="footer-section">
            <h4>友情链接</h4>
            <p>
              <a href="#help">帮助中心</a> | <a href="#about">关于我们</a> |{' '}
              <a href="#terms">服务条款</a>
            </p>
          </div>
        </div>
        <div className="footer-copyright">
          © 2025 校园二手交易平台. All Rights Reserved. | 数据库课程设计项目
        </div>
      </Footer>
    </AntLayout>
  );
};

export default Layout;