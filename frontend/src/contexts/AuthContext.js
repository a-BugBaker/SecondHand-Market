/**
 * 认证上下文 - 管理用户登录状态和通知数量
 */
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { api } from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // 初始化时从localStorage读取用户信息
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  // 获取未读通知数量
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.notifications.getList({ is_read: 0 });
      if (res.success) {
        setUnreadNotificationCount(res.data.unread_count || 0);
      }
    } catch (error) {
      console.error('获取未读通知失败:', error);
    }
  }, []);

  // 当用户登录后，获取未读通知数量
  useEffect(() => {
    if (user) {
      fetchUnreadCount();
    } else {
      setUnreadNotificationCount(0);
    }
  }, [user, fetchUnreadCount]);

  // 登录
  const login = (userData, token) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    setUser(userData);
  };

  // 登出
  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    setUnreadNotificationCount(0);
  };

  // 更新用户信息
  const updateUser = (newUserData) => {
    const updatedUser = { ...user, ...newUserData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  // 刷新未读通知数量（供其他组件调用）
  const refreshNotificationCount = () => {
    if (user) {
      fetchUnreadCount();
    }
  };

  const value = {
    user,
    loading,
    login,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    unreadNotificationCount,
    refreshNotificationCount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth必须在AuthProvider内使用');
  }
  return context;
};