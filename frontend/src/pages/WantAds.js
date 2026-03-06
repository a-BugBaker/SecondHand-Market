/**
 * 求购广场页面
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  List,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Tag,
  Avatar,
  Empty,
  message,
} from 'antd';
import {
  PlusOutlined,
  UserOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import './WantAds.css';

const { TextArea } = Input;
const { Option } = Select;

const WantAds = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [wantAds, setWantAds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [publishModalVisible, setPublishModalVisible] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchWantAds();
    fetchCategories();
  }, []);

  const fetchWantAds = async () => {
    setLoading(true);
    try {
      const res = await api.wantads.getList({ status: '求购中' });
      if (res.success) {
        setWantAds(res.data || []);
      }
    } catch (error) {
      console.error('获取求购列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.products.getCategories();
      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (error) {
      console.error('获取分类失败:', error);
    }
  };

  const handlePublish = () => {
    if (!isAuthenticated) {
      message.warning('请先登录');
      navigate('/login');
      return;
    }
    setPublishModalVisible(true);
  };

  const handleSubmit = async (values) => {
    try {
      const res = await api.wantads.publish(values);
      if (res.success) {
        message.success('求购信息发布成功！');
        setPublishModalVisible(false);
        form.resetFields();
        fetchWantAds();
      }
    } catch (error) {
      console.error('发布失败:', error);
    }
  };

  // 处理"我有此物品"按钮点击
  const handleHaveItem = (wantAd) => {
    if (!isAuthenticated) {
      message.warning('请先登录');
      navigate('/login');
      return;
    }
    
    // 跳转到发布商品页面，并带上求购信息作为参考
    Modal.confirm({
      title: '我有此物品',
      content: (
        <div>
          <p>您确定要响应这条求购信息吗？</p>
          <p><strong>求购标题：</strong>{wantAd.title}</p>
          {wantAd.desired_price && <p><strong>期望价格：</strong>¥{wantAd.desired_price}</p>}
          <p style={{ marginTop: 12, color: '#666' }}>
            点击确认后，将跳转到商品发布页面，您可以发布对应的商品。
          </p>
        </div>
      ),
      okText: '去发布商品',
      cancelText: '取消',
      onOk: () => {
        // 跳转到发布页面，可以将求购信息作为参数传递
        navigate('/publish', { 
          state: { 
            referenceWantAd: {
              title: wantAd.title,
              description: wantAd.description,
              desired_price: wantAd.desired_price,
              category_id: wantAd.category_id
            }
          }
        });
      }
    });
  };

  return (
    <div className="want-ads-page">
      <div className="container">
        <Card
          title={
            <Space>
              <span>💎 求购广场</span>
              <Tag color="orange">帮你找到心仪的物品</Tag>
            </Space>
          }
          extra={
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handlePublish}
            >
              发布求购
            </Button>
          }
        >
          <List
            loading={loading}
            dataSource={wantAds}
            locale={{
              emptyText: <Empty description="暂无求购信息" />,
            }}
            renderItem={(item) => (
              <Card className="want-ad-item" hoverable>
                <div className="want-ad-content">
                  <div className="want-ad-header">
                    <Space>
                      <Avatar src={item.avatar} icon={<UserOutlined />} />
                      <div>
                        <div className="user-name">{item.nickname}</div>
                        <div className="publish-time">
                          {new Date(item.created_at).toLocaleString('zh-CN')}
                        </div>
                      </div>
                    </Space>
                    {item.category_name && (
                      <Tag color="blue">{item.category_name}</Tag>
                    )}
                  </div>

                  <div className="want-ad-body">
                    <h3 className="want-ad-title">{item.title}</h3>
                    <p className="want-ad-description">{item.description}</p>
                    {item.desired_price && (
                      <div className="want-ad-price">
                        期望价格: <span className="price-tag">¥{item.desired_price}</span>
                      </div>
                    )}
                  </div>

                  <div className="want-ad-footer">
                    <Space>
                      <span>
                        <EyeOutlined /> {item.view_count || 0} 次浏览
                      </span>
                      <span>
                        <PhoneOutlined /> {item.contact_count || 0} 次联系
                      </span>
                    </Space>
                    <Button 
                      type="primary" 
                      size="small"
                      onClick={() => handleHaveItem(item)}
                    >
                      我有此物品
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          />
        </Card>
      </div>

      {/* 发布求购弹窗 */}
      <Modal
        title="发布求购信息"
        open={publishModalVisible}
        onCancel={() => {
          setPublishModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label="求购标题"
            name="title"
            rules={[
              { required: true, message: '请输入求购标题' },
              { max: 100, message: '标题不能超过100字' },
            ]}
          >
            <Input placeholder="例如：求购二手iPhone 13" maxLength={100} />
          </Form.Item>

          <Form.Item
            label="详细描述"
            name="description"
            rules={[{ required: true, message: '请输入详细描述' }]}
          >
            <TextArea
              rows={4}
              placeholder="请详细描述你想要的物品，包括品牌、型号、新旧程度等"
              maxLength={1000}
              showCount
            />
          </Form.Item>

          <Form.Item label="商品分类" name="category_id">
            <Select placeholder="选择商品分类">
              {categories
                .filter((cat) => !cat.parent_id)
                .map((cat) => (
                  <Option key={cat.category_id} value={cat.category_id}>
                    {cat.category_name}
                  </Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="期望价格"
            name="desired_price"
            rules={[{ type: 'number', min: 0, message: '价格必须大于0' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="期望价格（选填）"
              prefix="¥"
              precision={2}
              min={0}
            />
          </Form.Item>

          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setPublishModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                发布
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default WantAds;