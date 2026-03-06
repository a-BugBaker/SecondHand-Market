/**
 * 管理员后台页面
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  message,
  Tabs,
  Tag,
  Space,
  Image,
} from 'antd';
import {
  ShoppingOutlined,
  TeamOutlined,
  TransactionOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { api } from '../api/axios';
import { getImageUrl } from '../utils/imageUtils';
import './AdminDashboard.css';

const { TextArea } = Input;
const { Option } = Select;


// ✅ 添加：安全的数字格式化函数
const safeFormatNumber = (value, decimals = 1, defaultValue = '0') => {
  if (value === null || value === undefined) {
    return defaultValue;
  }

  const num = typeof value === 'number' ? value : parseFloat(value);

  if (isNaN(num)) {
    return defaultValue;
  }

  return num.toFixed(decimals);
};

// ✅ 添加：安全的日期格式化函数
const safeFormatDate = (value, defaultValue = '-') => {
  if (!value) {
    return defaultValue;
  }

  try {
    return new Date(value).toLocaleDateString('zh-CN');
  } catch (error) {
    return defaultValue;
  }
};


const AdminDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({});
  const [pendingProducts, setPendingProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [auditModalVisible, setAuditModalVisible] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [auditForm] = Form.useForm();
  
  // 投诉处理相关状态
  const [complaintModalVisible, setComplaintModalVisible] = useState(false);
  const [currentComplaint, setCurrentComplaint] = useState(null);
  const [complaintForm] = Form.useForm();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 获取统计数据
      const statsRes = await api.admin.getDashboard();
      if (statsRes.success) {
        setStats(statsRes.data);
      }

      // 获取待审核商品
      const productsRes = await api.admin.getPendingProducts();
      if (productsRes.success) {
        setPendingProducts(productsRes.data || []);
      }

      // 获取用户列表
      const usersRes = await api.admin.getUsers({});
      if (usersRes.success) {
        setUsers(usersRes.data || []);
      }

      // 获取待处理投诉
      const complaintsRes = await api.admin.getComplaints({ status: '待处理' });
      if (complaintsRes.success) {
        setComplaints(complaintsRes.data || []);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAuditProduct = (product) => {
    setCurrentProduct(product);
    setAuditModalVisible(true);
  };

  const handleSubmitAudit = async (values) => {
    if (!currentProduct) return;

    try {
      const res = await api.admin.auditProduct(currentProduct.product_id, {
        audit_result: values.audit_result,
        reject_reason: values.reject_reason,
      });

      if (res.success) {
        message.success('审核完成');
        setAuditModalVisible(false);
        auditForm.resetFields();
        fetchDashboardData();
      }
    } catch (error) {
      console.error('审核失败:', error);
    }
  };

  const handleUpdateUserStatus = async (userId, newStatus) => {
    try {
      const res = await api.admin.updateUserStatus(userId, { status: newStatus });
      if (res.success) {
        message.success(`用户已${newStatus}`);
        fetchDashboardData();
      }
    } catch (error) {
      console.error('操作失败:', error);
    }
  };

  // 打开投诉处理弹窗
  const handleOpenComplaintModal = (complaint) => {
    setCurrentComplaint(complaint);
    setComplaintModalVisible(true);
    complaintForm.resetFields();
  };

  // 提交投诉处理
  const handleSubmitComplaint = async (values) => {
    if (!currentComplaint) return;
    
    try {
      const res = await api.admin.handleComplaint(currentComplaint.complaint_id, {
        status: values.status,
        admin_reply: values.admin_reply,
      });
      
      if (res.success) {
        message.success('投诉处理成功');
        setComplaintModalVisible(false);
        complaintForm.resetFields();
        fetchDashboardData();
      } else {
        message.error(res.message || '处理失败');
      }
    } catch (error) {
      console.error('处理投诉失败:', error);
      message.error('处理投诉失败');
    }
  };

  // 待审核商品表格列
  const productColumns = [
    {
      title: '商品ID',
      dataIndex: 'product_id',
      key: 'product_id',
      width: 80,
    },
    {
      title: '主图',
      dataIndex: 'main_image_url',
      key: 'main_image_url',
      width: 80,
      render: (url) => (
        <Image
          src={getImageUrl(url)}
          width={60}
          height={60}
          style={{ objectFit: 'cover', borderRadius: 4 }}
          fallback="/images/default_product.svg"
        />
      ),
    },
    {
      title: '商品标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '卖家',
      dataIndex: 'seller_nickname',
      key: 'seller_nickname',
    },
    {
      title: '分类',
      dataIndex: 'category_name',
      key: 'category_name',
    },
    {
      title: '价格',
      dataIndex: 'price',
      key: 'price',
      render: (price) => `¥${price}`,
    },
    {
      title: '发布时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => window.open(`/products/${record.product_id}`, '_blank')}
          >
            查看
          </Button>
          <Button type="primary" size="small" onClick={() => handleAuditProduct(record)}>
            审核
          </Button>
        </Space>
      ),
    },
  ];

  // 用户表格列
  const userColumns = [
    {
      title: '用户ID',
      dataIndex: 'user_id',
      key: 'user_id',
      width: 80,
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: '昵称',
      dataIndex: 'nickname',
      key: 'nickname',
    },
    {
      title: '学号',
      dataIndex: 'student_id',
      key: 'student_id',
    },
    {
      title: '认证状态',
      dataIndex: 'certification_status',
      key: 'certification_status',
      render: (status) => {
        const colorMap = {
          '已认证': 'gold',
          '审核中': 'blue',
          '未认证': 'default',
        };
        return <Tag color={colorMap[status]}>{status}</Tag>;
      },
    },
    {
      title: '账号状态',
      dataIndex: 'account_status',
      key: 'account_status',
      render: (status) => (
        <Tag color={status === '正常' ? 'green' : 'red'}>{status}</Tag>
      ),
    },
    {
      title: '信誉分',
      dataIndex: 'reputation_score',
      key: 'reputation_score',
      render: (score) => safeFormatNumber(score, 1),
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time) => safeFormatDate(time),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          {record.account_status === '正常' ? (
            <Button
              danger
              size="small"
              onClick={() => handleUpdateUserStatus(record.user_id, '冻结')}
            >
              冻结
            </Button>
          ) : (
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateUserStatus(record.user_id, '正常')}
            >
              解冻
            </Button>
          )}
        </Space>
      ),
    },
  ];

  // 投诉表格列
  const complaintColumns = [
    {
      title: '投诉ID',
      dataIndex: 'complaint_id',
      key: 'complaint_id',
      width: 80,
    },
    {
      title: '投诉人',
      dataIndex: 'complainant_nickname',
      key: 'complainant_nickname',
    },
    {
      title: '被投诉人',
      dataIndex: 'defendant_nickname',
      key: 'defendant_nickname',
    },
    {
      title: '投诉类型',
      dataIndex: 'complaint_type',
      key: 'complaint_type',
    },
    {
      title: '投诉理由',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: '提交时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button type="primary" size="small" onClick={() => handleOpenComplaintModal(record)}>
          处理
        </Button>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'overview',
      label: '数据概览',
      children: (
        <div>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="总用户数"
                  value={stats.total_users || 0}
                  prefix={<TeamOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="总商品数"
                  value={stats.total_products || 0}
                  prefix={<ShoppingOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="总订单数"
                  value={stats.total_orders || 0}
                  prefix={<TransactionOutlined />}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="交易总额"
                  value={stats.total_transaction_amount || 0}
                  prefix={<DollarOutlined />}
                  precision={2}
                  valueStyle={{ color: '#f5222d' }}
                />
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="今日新增用户"
                  value={stats.today_new_users || 0}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="今日新增商品"
                  value={stats.today_new_products || 0}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="待审核商品"
                  value={stats.pending_products || 0}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="待处理投诉"
                  value={stats.pending_complaints || 0}
                  valueStyle={{ color: '#f5222d' }}
                />
              </Card>
            </Col>
          </Row>
        </div>
      ),
    },
    {
      key: 'products',
      label: `商品审核 (${pendingProducts.length})`,
      children: (
        <Table
          columns={productColumns}
          dataSource={pendingProducts}
          loading={loading}
          rowKey="product_id"
          pagination={{ pageSize: 10 }}
        />
      ),
    },
    {
      key: 'users',
      label: '用户管理',
      children: (
        <Table
          columns={userColumns}
          dataSource={users}
          loading={loading}
          rowKey="user_id"
          pagination={{ pageSize: 10 }}
        />
      ),
    },
    {
      key: 'complaints',
      label: `投诉处理 (${complaints.length})`,
      children: (
        <Table
          columns={complaintColumns}
          dataSource={complaints}
          loading={loading}
          rowKey="complaint_id"
          pagination={{ pageSize: 10 }}
        />
      ),
    },
  ];

  return (
    <div className="admin-dashboard-page">
      <div className="container">
        <Card title="🔧 管理员后台">
          <Tabs items={tabItems} />
        </Card>
      </div>

      {/* 商品审核弹窗 */}
      <Modal
        title="商品审核"
        open={auditModalVisible}
        onCancel={() => {
          setAuditModalVisible(false);
          auditForm.resetFields();
        }}
        footer={null}
        width={700}
      >
        {currentProduct && (
          <div>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Row gutter={16}>
                <Col span={8}>
                  <Image
                    src={getImageUrl(currentProduct.main_image_url)}
                    width="100%"
                    fallback="/images/default_product.svg"
                  />
                </Col>
                <Col span={16}>
                  <h3>{currentProduct.title}</h3>
                  <p><strong>价格:</strong> ¥{currentProduct.price}</p>
                  <p><strong>卖家:</strong> {currentProduct.seller_nickname}</p>
                  <p><strong>分类:</strong> {currentProduct.category_name}</p>
                  <p><strong>描述:</strong> {currentProduct.description}</p>
                </Col>
              </Row>
            </Card>

            <Form form={auditForm} onFinish={handleSubmitAudit} layout="vertical">
              <Form.Item
                label="审核结果"
                name="audit_result"
                rules={[{ required: true, message: '请选择审核结果' }]}
              >
                <Select placeholder="请选择审核结果">
                  <Option value="已上架">
                    <CheckCircleOutlined style={{ color: '#52c41a' }} /> 审核通过
                  </Option>
                  <Option value="审核未通过">
                    <CloseCircleOutlined style={{ color: '#f5222d' }} /> 审核不通过
                  </Option>
                </Select>
              </Form.Item>

              <Form.Item
                noStyle
                shouldUpdate={(prevValues, currentValues) =>
                  prevValues.audit_result !== currentValues.audit_result
                }
              >
                {({ getFieldValue }) =>
                  getFieldValue('audit_result') === '审核未通过' ? (
                    <Form.Item
                      label="不通过原因"
                      name="reject_reason"
                      rules={[{ required: true, message: '请填写不通过原因' }]}
                    >
                      <TextArea
                        rows={3}
                        placeholder="请详细说明审核不通过的原因..."
                        maxLength={255}
                        showCount
                      />
                    </Form.Item>
                  ) : null
                }
              </Form.Item>

              <Form.Item>
                <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                  <Button onClick={() => setAuditModalVisible(false)}>取消</Button>
                  <Button type="primary" htmlType="submit">
                    提交审核
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>

      {/* 投诉处理弹窗 */}
      <Modal
        title="处理投诉"
        open={complaintModalVisible}
        onCancel={() => {
          setComplaintModalVisible(false);
          complaintForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        {currentComplaint && (
          <div>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Row gutter={[16, 8]}>
                <Col span={12}>
                  <p><strong>投诉ID:</strong> {currentComplaint.complaint_id}</p>
                </Col>
                <Col span={12}>
                  <p><strong>投诉类型:</strong> {currentComplaint.complaint_type}</p>
                </Col>
                <Col span={12}>
                  <p><strong>投诉人:</strong> {currentComplaint.complainant_nickname || `用户${currentComplaint.complainant_id}`}</p>
                </Col>
                <Col span={12}>
                  <p><strong>被投诉人:</strong> {currentComplaint.defendant_nickname || `用户${currentComplaint.defendant_id}`}</p>
                </Col>
                <Col span={24}>
                  <p><strong>投诉理由:</strong> {currentComplaint.reason}</p>
                </Col>
                <Col span={24}>
                  <p><strong>提交时间:</strong> {new Date(currentComplaint.created_at).toLocaleString('zh-CN')}</p>
                </Col>
              </Row>
            </Card>

            <Form form={complaintForm} onFinish={handleSubmitComplaint} layout="vertical">
              <Form.Item
                label="处理结果"
                name="status"
                rules={[{ required: true, message: '请选择处理结果' }]}
              >
                <Select placeholder="请选择处理结果">
                  <Option value="已处理">
                    <CheckCircleOutlined style={{ color: '#52c41a' }} /> 投诉成立
                  </Option>
                  <Option value="已驳回">
                    <CloseCircleOutlined style={{ color: '#f5222d' }} /> 投诉驳回
                  </Option>
                </Select>
              </Form.Item>

              <Form.Item
                label="处理回复"
                name="admin_reply"
                rules={[{ required: true, message: '请填写处理回复' }]}
              >
                <TextArea
                  rows={4}
                  placeholder="请填写对投诉的处理意见和回复..."
                  maxLength={500}
                  showCount
                />
              </Form.Item>

              <Form.Item>
                <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                  <Button onClick={() => setComplaintModalVisible(false)}>取消</Button>
                  <Button type="primary" htmlType="submit">
                    提交处理
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminDashboard;