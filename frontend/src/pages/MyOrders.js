/**
 * 我的订单页面
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  Tabs,
  Table,
  Tag,
  Button,
  Space,
  Modal,
  Rate,
  Input,
  message,
  Empty,
  Avatar,
} from 'antd';
import {
  ShoppingCartOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import { api } from '../api/axios';
import { getImageUrl, getAvatarUrl } from '../utils/imageUtils';
import './MyOrders.css';

const { TextArea } = Input;

const MyOrders = () => {
  const [activeTab, setActiveTab] = useState('buy');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    fetchOrders();
  }, [activeTab]);

  const fetchOrders = async (status = null) => {
    setLoading(true);
    try {
      const res = await api.orders.getMyOrders({
        type: activeTab,
        status: status,
      });
      if (res.success) {
        setOrders(res.data || []);
      }
    } catch (error) {
      console.error('获取订单失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await api.orders.updateStatus(orderId, { status: newStatus });
      if (res.success) {
        message.success('操作成功');
        fetchOrders();
      }
    } catch (error) {
      console.error('操作失败:', error);
    }
  };

  const handleReview = (order) => {
    setCurrentOrder(order);
    setReviewModalVisible(true);
  };

  const handleSubmitReview = async () => {
    if (!currentOrder) return;

    try {
      const res = await api.orders.submitReview(currentOrder.order_id, {
        rating,
        comment,
      });

      if (res.success) {
        message.success('评价提交成功');
        setReviewModalVisible(false);
        setRating(5);
        setComment('');
        fetchOrders();
      }
    } catch (error) {
      console.error('评价失败:', error);
    }
  };

  // 订单状态标签
  const getStatusTag = (status) => {
    const statusMap = {
      '待支付': { color: 'orange', icon: <DollarOutlined /> },
      '待发货': { color: 'blue', icon: <ShoppingCartOutlined /> },
      '待收货': { color: 'cyan', icon: <ShoppingCartOutlined /> },
      '已完成': { color: 'green', icon: <CheckCircleOutlined /> },
      '已取消': { color: 'red', icon: <CloseCircleOutlined /> },
    };

    const config = statusMap[status] || {};
    return (
      <Tag color={config.color} icon={config.icon}>
        {status}
      </Tag>
    );
  };

  // 订单操作按钮
  const getOrderActions = (record) => {
    const isBuyer = activeTab === 'buy';
    const actions = [];

    if (isBuyer) {
      // 买家视角
      switch (record.status) {
        case '待支付':
          actions.push(
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateStatus(record.order_id, '待发货')}
            >
              确认支付
            </Button>,
            <Button
              size="small"
              onClick={() => handleUpdateStatus(record.order_id, '已取消')}
            >
              取消订单
            </Button>
          );
          break;
        case '待收货':
          actions.push(
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateStatus(record.order_id, '已完成')}
            >
              确认收货
            </Button>
          );
          break;
        case '已完成':
          if (!record.is_buyer_reviewed) {
            actions.push(
              <Button size="small" onClick={() => handleReview(record)}>
                评价卖家
              </Button>
            );
          }
          break;
      }
    } else {
      // 卖家视角
      switch (record.status) {
        case '待发货':
          actions.push(
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateStatus(record.order_id, '待收货')}
            >
              确认发货
            </Button>
          );
          break;
        case '已完成':
          if (!record.is_seller_reviewed) {
            actions.push(
              <Button size="small" onClick={() => handleReview(record)}>
                评价买家
              </Button>
            );
          }
          break;
      }
    }

    return <Space>{actions}</Space>;
  };

  const columns = [
    {
      title: '订单号',
      dataIndex: 'order_no',
      key: 'order_no',
      width: 180,
    },
    {
      title: '商品信息',
      key: 'product',
      render: (_, record) => (
        <div className="order-product-info">
          <Avatar
            src={getImageUrl(record.product_image)}
            size={64}
            shape="square"
            style={{ marginRight: 12 }}
          />
          <div>
            <div className="product-title">{record.product_title}</div>
            <div className="price-tag">¥{record.total_price}</div>
          </div>
        </div>
      ),
    },
    {
      title: activeTab === 'buy' ? '卖家' : '买家',
      key: 'user',
      render: (_, record) => (
        <Space>
          <Avatar
            src={getAvatarUrl(activeTab === 'buy' ? record.seller_avatar : record.buyer_avatar)}
            size={32}
          />
          <span>
            {activeTab === 'buy' ? record.seller_nickname : record.buyer_nickname}
          </span>
        </Space>
      ),
    },
    {
      title: '订单状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => getStatusTag(status),
    },
    {
      title: '下单时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => getOrderActions(record),
    },
  ];

  const tabItems = [
    {
      key: 'buy',
      label: '我买到的',
      children: (
        <Table
          columns={columns}
          dataSource={orders}
          loading={loading}
          rowKey="order_id"
          locale={{
            emptyText: <Empty description="暂无订单" />,
          }}
        />
      ),
    },
    {
      key: 'sell',
      label: '我卖出的',
      children: (
        <Table
          columns={columns}
          dataSource={orders}
          loading={loading}
          rowKey="order_id"
          locale={{
            emptyText: <Empty description="暂无订单" />,
          }}
        />
      ),
    },
  ];

  return (
    <div className="my-orders-page">
      <div className="container">
        <Card title="我的订单">
          <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
        </Card>
      </div>

      {/* 评价弹窗 */}
      <Modal
        title="订单评价"
        open={reviewModalVisible}
        onOk={handleSubmitReview}
        onCancel={() => {
          setReviewModalVisible(false);
          setRating(5);
          setComment('');
        }}
        okText="提交评价"
        cancelText="取消"
      >
        {currentOrder && (
          <div>
            <div className="review-product-info">
              <Space>
                <Avatar
                  src={getImageUrl(currentOrder.product_image)}
                  size={64}
                  shape="square"
                />
                <div>
                  <div>{currentOrder.product_title}</div>
                  <div className="price-tag">¥{currentOrder.total_price}</div>
                </div>
              </Space>
            </div>

            <div style={{ marginTop: 24 }}>
              <div style={{ marginBottom: 8 }}>评分：</div>
              <Rate value={rating} onChange={setRating} />
            </div>

            <div style={{ marginTop: 16 }}>
              <div style={{ marginBottom: 8 }}>评价内容：</div>
              <TextArea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="说说你的使用感受吧..."
                maxLength={500}
                showCount
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MyOrders;