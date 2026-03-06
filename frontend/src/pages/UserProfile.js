/**
 * 用户个人中心页面
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Avatar,
  Descriptions,
  Button,
  Modal,
  Form,
  Input,
  Upload,
  message,
  Progress,
  Statistic,
  Tag,
  Table,
  Empty,
  Spin,
} from 'antd';
import {
  UserOutlined,
  EditOutlined,
  SafetyCertificateOutlined,
  TrophyOutlined,
  ShoppingOutlined,
  HeartOutlined,
  UploadOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/axios';
import { getImageUrl } from '../utils/imageUtils';
import './UserProfile.css';

const UserProfile = () => {
  const { user, updateUser } = useAuth();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [certModalVisible, setCertModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [certForm] = Form.useForm();
  const [transactions, setTransactions] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(false);

  // 获取交易记录
  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setTransactionLoading(true);
    try {
      // 获取买入和卖出的已完成订单
      const [buyRes, sellRes] = await Promise.all([
        api.orders.getMyOrders({ type: 'buy', status: '已完成' }),
        api.orders.getMyOrders({ type: 'sell', status: '已完成' })
      ]);
      
      const buyOrders = (buyRes.success ? buyRes.data : []).map(order => ({
        ...order,
        transaction_type: 'buy'
      }));
      const sellOrders = (sellRes.success ? sellRes.data : []).map(order => ({
        ...order,
        transaction_type: 'sell'
      }));
      
      // 合并并按时间排序
      const allTransactions = [...buyOrders, ...sellOrders].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      
      setTransactions(allTransactions);
    } catch (error) {
      console.error('获取交易记录失败:', error);
    } finally {
      setTransactionLoading(false);
    }
  };

  const handleEditProfile = () => {
    form.setFieldsValue({
      nickname: user.nickname,
      contact_info: user.contact_info,
    });
    setEditModalVisible(true);
  };

  const handleUpdateProfile = async (values) => {
    try {
      // 这里应该调用更新用户信息的API
      message.success('个人信息更新成功');
      updateUser(values);
      setEditModalVisible(false);
    } catch (error) {
      console.error('更新失败:', error);
    }
  };

  const handleCertification = () => {
    setCertModalVisible(true);
  };

  const handleSubmitCertification = async (values) => {
    try {
      // 这里应该调用提交认证的API
      message.success('认证申请已提交，请等待审核');
      setCertModalVisible(false);
      certForm.resetFields();
    } catch (error) {
      console.error('提交失败:', error);
    }
  };

  // 信誉等级
  const getReputationLevel = (score) => {
    if (score >= 90) return { level: '优秀', color: '#52c41a' };
    if (score >= 70) return { level: '良好', color: '#1890ff' };
    if (score >= 50) return { level: '一般', color: '#faad14' };
    return { level: '较差', color: '#f5222d' };
  };

  const reputation = getReputationLevel(user?.reputation_score || 100);

  return (
    <div className="user-profile-page">
      <div className="container">
        <Row gutter={[24, 24]}>
          {/* 左侧：用户信息卡片 */}
          <Col xs={24} md={8}>
            <Card className="profile-card">
              <div className="profile-header">
                <Avatar
                  size={100}
                  src={user?.avatar}
                  icon={<UserOutlined />}
                  className="profile-avatar"
                />
                <h2 className="profile-name">{user?.nickname}</h2>
                <div className="profile-username">@{user?.username}</div>

                <div className="certification-status">
                  {user?.certification_status === '已认证' ? (
                    <Tag color="gold" icon={<SafetyCertificateOutlined />}>
                      已认证用户
                    </Tag>
                  ) : user?.certification_status === '审核中' ? (
                    <Tag color="blue">认证审核中</Tag>
                  ) : (
                    <Button
                      type="link"
                      icon={<SafetyCertificateOutlined />}
                      onClick={handleCertification}
                    >
                      申请学生认证
                    </Button>
                  )}
                </div>

                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  block
                  style={{ marginTop: 16 }}
                  onClick={handleEditProfile}
                >
                  编辑资料
                </Button>
              </div>

              <div className="reputation-section">
                <div className="reputation-header">
                  <TrophyOutlined style={{ fontSize: 20, color: reputation.color }} />
                  <span className="reputation-label">信誉评分</span>
                </div>
                <div className="reputation-score" style={{ color: reputation.color }}>
                  {user?.reputation_score?.toFixed(1) || 100}
                </div>
                <Progress
                  percent={user?.reputation_score || 100}
                  strokeColor={reputation.color}
                  showInfo={false}
                />
                <div className="reputation-level">
                  信誉等级: <Tag color={reputation.color}>{reputation.level}</Tag>
                </div>
              </div>
            </Card>

            <Card title="统计数据" style={{ marginTop: 16 }}>
              <Row gutter={16}>
                <Col span={12}>
                  <Statistic
                    title="发布商品"
                    value={user?.product_count || 0}
                    prefix={<ShoppingOutlined />}
                  />
                </Col>
                <Col span={12}>
                  <Statistic
                    title="收藏商品"
                    value={user?.favorite_count || 0}
                    prefix={<HeartOutlined />}
                  />
                </Col>
              </Row>
              <Row gutter={16} style={{ marginTop: 16 }}>
                <Col span={12}>
                  <Statistic
                    title="好评数"
                    value={user?.good_review_count || 0}
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Col>
                <Col span={12}>
                  <Statistic
                    title="差评数"
                    value={user?.bad_review_count || 0}
                    valueStyle={{ color: '#cf1322' }}
                  />
                </Col>
              </Row>
            </Card>
          </Col>

          {/* 右侧：详细信息 */}
          <Col xs={24} md={16}>
            <Card title="个人信息">
              <Descriptions column={1} bordered>
                <Descriptions.Item label="用户名">
                  {user?.username}
                </Descriptions.Item>
                <Descriptions.Item label="昵称">
                  {user?.nickname}
                </Descriptions.Item>
                <Descriptions.Item label="联系方式">
                  {user?.contact_info}
                </Descriptions.Item>
                <Descriptions.Item label="学号">
                  {user?.student_id || '未填写'}
                </Descriptions.Item>
                <Descriptions.Item label="认证状态">
                  {user?.certification_status === '已认证' ? (
                    <Tag color="gold" icon={<SafetyCertificateOutlined />}>
                      已认证
                    </Tag>
                  ) : user?.certification_status === '审核中' ? (
                    <Tag color="blue">审核中</Tag>
                  ) : (
                    <Tag>未认证</Tag>
                  )}
                </Descriptions.Item>
                <Descriptions.Item label="账号状态">
                  {user?.account_status === '正常' ? (
                    <Tag color="green">正常</Tag>
                  ) : (
                    <Tag color="red">冻结</Tag>
                  )}
                </Descriptions.Item>
                <Descriptions.Item label="注册时间">
                  {user?.created_at
                    ? new Date(user.created_at).toLocaleString('zh-CN')
                    : '-'}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Card title="交易记录" style={{ marginTop: 16 }}>
              {transactionLoading ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <Spin tip="加载中..." />
                </div>
              ) : transactions.length > 0 ? (
                <Table
                  dataSource={transactions}
                  rowKey="order_id"
                  pagination={{ pageSize: 5 }}
                  columns={[
                    {
                      title: '类型',
                      key: 'type',
                      width: 80,
                      render: (_, record) => (
                        <Tag color={record.transaction_type === 'buy' ? 'blue' : 'green'}>
                          {record.transaction_type === 'buy' ? '买入' : '卖出'}
                        </Tag>
                      ),
                    },
                    {
                      title: '商品',
                      key: 'product',
                      render: (_, record) => (
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <Avatar
                            src={getImageUrl(record.product_image)}
                            size={40}
                            shape="square"
                            style={{ marginRight: 8 }}
                          />
                          <span style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {record.product_title}
                          </span>
                        </div>
                      ),
                    },
                    {
                      title: '金额',
                      dataIndex: 'total_price',
                      key: 'price',
                      width: 100,
                      render: (price) => (
                        <span style={{ color: '#f50', fontWeight: 'bold' }}>¥{price}</span>
                      ),
                    },
                    {
                      title: '交易时间',
                      dataIndex: 'created_at',
                      key: 'time',
                      width: 160,
                      render: (time) => new Date(time).toLocaleString('zh-CN'),
                    },
                    {
                      title: '状态',
                      key: 'status',
                      width: 80,
                      render: () => (
                        <Tag color="green" icon={<CheckCircleOutlined />}>
                          已完成
                        </Tag>
                      ),
                    },
                  ]}
                />
              ) : (
                <Empty description="暂无交易记录" />
              )}
            </Card>
          </Col>
        </Row>
      </div>

      {/* 编辑资料弹窗 */}
      <Modal
        title="编辑个人资料"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleUpdateProfile} layout="vertical">
          <Form.Item
            label="昵称"
            name="nickname"
            rules={[{ required: true, message: '请输入昵称' }]}
          >
            <Input placeholder="请输入昵称" />
          </Form.Item>

          <Form.Item
            label="联系方式"
            name="contact_info"
            rules={[{ required: true, message: '请输入联系方式' }]}
          >
            <Input placeholder="请输入手机号或邮箱" />
          </Form.Item>

          <Form.Item label="头像">
            <Upload
              name="avatar"
              listType="picture-card"
              maxCount={1}
              beforeUpload={() => false}
            >
              <div>
                <UploadOutlined />
                <div style={{ marginTop: 8 }}>上传头像</div>
              </div>
            </Upload>
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              保存
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 学生认证弹窗 */}
      <Modal
        title="学生认证"
        open={certModalVisible}
        onCancel={() => setCertModalVisible(false)}
        footer={null}
      >
        <Form form={certForm} onFinish={handleSubmitCertification} layout="vertical">
          <Form.Item
            label="学号"
            name="student_id"
            rules={[{ required: true, message: '请输入学号' }]}
          >
            <Input placeholder="请输入学号" />
          </Form.Item>

          <Form.Item
            label="学生证照片"
            name="certification_image"
            rules={[{ required: true, message: '请上传学生证照片' }]}
          >
            <Upload
              name="certification"
              listType="picture-card"
              maxCount={1}
              beforeUpload={() => false}
            >
              <div>
                <UploadOutlined />
                <div style={{ marginTop: 8 }}>上传学生证</div>
              </div>
            </Upload>
          </Form.Item>

          <div className="cert-tips">
            <p>📝 认证说明：</p>
            <ul>
              <li>请上传清晰的学生证照片</li>
              <li>确保学号、姓名、照片清晰可见</li>
              <li>认证通过后将获得认证标识</li>
              <li>认证信息仅用于平台身份验证</li>
            </ul>
          </div>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              提交认证
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserProfile;