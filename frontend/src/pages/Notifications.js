/**
 * 通知消息页面
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  List,
  Button,
  Badge,
  Space,
  Empty,
  Typography,
  Divider,
} from 'antd';
import {
  BellOutlined,
  CheckOutlined,
  DeleteOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import './Notifications.css';

const { Paragraph } = Typography;

const Notifications = () => {
  const navigate = useNavigate();
  const { refreshNotificationCount } = useAuth();
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.notifications.getList({});
      if (res.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unread_count || 0);
      }
    } catch (error) {
      console.error('获取通知失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      const res = await api.notifications.markAsRead(notificationId);
      if (res.success) {
        fetchNotifications();
        // 刷新全局未读通知数量
        refreshNotificationCount();
      }
    } catch (error) {
      console.error('标记已读失败:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const res = await api.notifications.markAllAsRead();
      if (res.success) {
        fetchNotifications();
        // 刷新全局未读通知数量
        refreshNotificationCount();
      }
    } catch (error) {
      console.error('标记全部已读失败:', error);
    }
  };

  const handleNotificationClick = (notification) => {
    // 标记为已读
    if (!notification.is_read) {
      handleMarkAsRead(notification.notification_id);
    }

    // 跳转到相关页面
    if (notification.link_url) {
      navigate(notification.link_url);
    }
  };

  // 通知类型图标
  const getNotificationIcon = (type) => {
    const iconMap = {
      '系统消息': '📢',
      '订单状态': '📦',
      '商品审核': '✅',
      '评价提醒': '⭐',
      '投诉处理': '⚠️',
    };
    return iconMap[type] || '📬';
  };

  return (
    <div className="notifications-page">
      <div className="container">
        <Card
          title={
            <Space>
              <BellOutlined />
              <span>我的通知</span>
              <Badge count={unreadCount} />
            </Space>
          }
          extra={
            <Button
              icon={<CheckOutlined />}
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0}
            >
              全部已读
            </Button>
          }
        >
          <List
            loading={loading}
            dataSource={notifications}
            locale={{
              emptyText: <Empty description="暂无通知" />,
            }}
            renderItem={(item) => (
              <List.Item
                className={`notification-item ${!item.is_read ? 'unread' : ''}`}
                onClick={() => handleNotificationClick(item)}
                style={{ cursor: 'pointer' }}
              >
                <div className="notification-content">
                  <div className="notification-icon">
                    {getNotificationIcon(item.type)}
                  </div>
                  <div className="notification-body">
                    <div className="notification-header">
                      <Space>
                        <span className="notification-type">{item.type}</span>
                        {!item.is_read && <Badge status="processing" />}
                      </Space>
                      <span className="notification-time">
                        {new Date(item.created_at).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <div className="notification-title">{item.title}</div>
                    <Paragraph
                      className="notification-text"
                      ellipsis={{ rows: 2, expandable: true }}
                    >
                      {item.content}
                    </Paragraph>
                  </div>
                </div>
              </List.Item>
            )}
          />
        </Card>
      </div>
    </div>
  );
};

export default Notifications;