/**
 * 商品详情页
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Tag,
  Avatar,
  Space,
  Divider,
  Modal,
  Form,
  Input,
  Select,
  message,
  Descriptions,
  Spin,
} from 'antd';
import {
  HeartOutlined,
  HeartFilled,
  ShoppingCartOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
  EnvironmentOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/axios';
import { getImageUrl } from '../utils/imageUtils';
import './ProductDetail.css';

const { TextArea } = Input;
const { Option } = Select;

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [orderModalVisible, setOrderModalVisible] = useState(false);
  const [complaintModalVisible, setComplaintModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [complaintForm] = Form.useForm();

  useEffect(() => {
    fetchProductDetail();
  }, [id]);

  const fetchProductDetail = async () => {
    setLoading(true);
    try {
      const res = await api.products.getDetail(id);
      if (res.success) {
        setProduct(res.data);
      }
    } catch (error) {
      console.error('获取商品详情失败:', error);
      message.error('商品不存在或已下架');
      navigate('/products');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      message.warning('请先登录');
      navigate('/login');
      return;
    }

    try {
      const res = await api.products.toggleFavorite(id);
      if (res.success) {
        setIsFavorite(res.data.is_favorite);
        message.success(res.data.is_favorite ? '收藏成功' : '取消收藏');
        // 更新收藏数
        setProduct(prev => ({
          ...prev,
          favorite_count: prev.favorite_count + (res.data.is_favorite ? 1 : -1),
        }));
      }
    } catch (error) {
      console.error('操作失败:', error);
    }
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      message.warning('请先登录');
      navigate('/login');
      return;
    }

    if (product.seller_id === user.user_id) {
      message.warning('不能购买自己的商品');
      return;
    }

    setOrderModalVisible(true);
  };

  const handleComplaint = () => {
    if (!isAuthenticated) {
      message.warning('请先登录');
      navigate('/login');
      return;
    }

    if (product.seller_id === user.user_id) {
      message.warning('不能投诉自己的商品');
      return;
    }

    setComplaintModalVisible(true);
  };

  const handleSubmitComplaint = async (values) => {
    try {
      const res = await api.complaints.submit({
        ...values,
        defendant_id: product.seller_id,
        product_id: product.product_id,
      });

      if (res.success) {
        message.success('投诉已提交，我们将尽快处理');
        setComplaintModalVisible(false);
        complaintForm.resetFields();
      }
    } catch (error) {
      console.error('投诉失败:', error);
    }
  };

  const handleCreateOrder = async (values) => {
    try {
      const res = await api.orders.create({
        product_id: product.product_id,
        ...values,
      });

      if (res.success) {
        message.success('下单成功！');
        setOrderModalVisible(false);
        form.resetFields();
        navigate('/my-orders');
      }
    } catch (error) {
      console.error('下单失败:', error);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const conditionColors = {
    '全新': 'blue',
    '九成新': 'green',
    '八成新': 'cyan',
    '七成新': 'orange',
    '六成新以下': 'red',
  };

  return (
    <div className="product-detail-page">
      <div className="container">
        <Card>
          <Row gutter={[32, 32]}>
            {/* 左侧：商品图片 */}
            <Col xs={24} md={12}>
              <div className="product-image-container">
                <img
                  src={getImageUrl(product.main_image_url)}
                  alt={product.title}
                  className="product-main-image"
                  onError={(e) => {
                    if (!e.target.dataset.fallback) {
                      e.target.dataset.fallback = 'true';
                      e.target.src = '/images/default_product.svg';
                    }
                  }}
                />
                <div className="product-stats">
                  <Space size="large">
                    <span>
                      <EyeOutlined /> {product.view_count || 0} 浏览
                    </span>
                    <span>
                      <HeartOutlined /> {product.favorite_count || 0} 收藏
                    </span>
                  </Space>
                </div>
              </div>
            </Col>

            {/* 右侧：商品信息 */}
            <Col xs={24} md={12}>
              <div className="product-info">
                <h1 className="product-title">{product.title}</h1>

                <div className="product-tags">
                  <Tag color={conditionColors[product.condition]}>
                    {product.condition}
                  </Tag>
                  <Tag icon={<EnvironmentOutlined />}>{product.campus}</Tag>
                  <Tag>{product.category_name}</Tag>
                </div>

                <div className="product-price-section">
                  <div className="price-tag">¥{product.price}</div>
                  {product.original_price && (
                    <div className="original-price">
                      原价: ¥{product.original_price}
                    </div>
                  )}
                  {product.is_negotiable && (
                    <Tag color="orange">可议价</Tag>
                  )}
                </div>

                <Divider />

                {/* 商品描述 */}
                <div className="product-description">
                  <h3>商品描述</h3>
                  <p>{product.description || '暂无描述'}</p>
                </div>

                <Divider />

                {/* 商品详情 */}
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="交易地点">
                    <EnvironmentOutlined /> {product.location}
                  </Descriptions.Item>
                  <Descriptions.Item label="发布时间">
                    <ClockCircleOutlined />{' '}
                    {new Date(product.created_at).toLocaleString('zh-CN')}
                  </Descriptions.Item>
                </Descriptions>

                <Divider />

                {/* 卖家信息 */}
                <div className="seller-info" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <h3>卖家信息</h3>
                    <Space size="middle">
                      <Avatar
                        size={48}
                        src={product.seller_avatar}
                        icon={<UserOutlined />}
                      />
                      <div>
                        <div className="seller-name">
                          {product.seller_nickname}
                          {product.seller_certification === '已认证' && (
                            <Tag color="gold" icon={<SafetyCertificateOutlined />}>
                              已认证
                            </Tag>
                          )}
                        </div>
                        <div className="seller-reputation">
                          信誉分: {product.seller_reputation || 100}
                        </div>
                      </div>
                    </Space>
                  </div>
                  {/* 投诉按钮 */}
                  {product.seller_id !== user?.user_id && (
                    <Button
                      type="link"
                      danger
                      icon={<WarningOutlined />}
                      onClick={handleComplaint}
                    >
                      投诉卖家
                    </Button>
                  )}
                </div>

                <Divider />

                {/* 操作按钮 */}
                <div className="product-actions">
                  <Space size="large" style={{ width: '100%' }}>
                    <Button
                      size="large"
                      icon={isFavorite ? <HeartFilled /> : <HeartOutlined />}
                      onClick={handleToggleFavorite}
                      danger={isFavorite}
                    >
                      {isFavorite ? '已收藏' : '收藏'}
                    </Button>
                    <Button
                      type="primary"
                      size="large"
                      icon={<ShoppingCartOutlined />}
                      onClick={handleBuyNow}
                      block
                      disabled={product.status !== '已上架'}
                    >
                      {product.status === '已上架' ? '立即购买' : '商品已下架'}
                    </Button>
                  </Space>
                </div>
              </div>
            </Col>
          </Row>
        </Card>
      </div>

      {/* 下单弹窗 */}
      <Modal
        title="确认订单"
        open={orderModalVisible}
        onCancel={() => {
          setOrderModalVisible(false);
          form.resetFields();
        }}
        footer={null}
      >
        <Form form={form} onFinish={handleCreateOrder} layout="vertical">
          <Form.Item label="商品信息">
            <Card size="small">
              <Space>
                <img
                  src={getImageUrl(product.main_image_url)}
                  alt={product.title}
                  style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 4 }}
                  onError={(e) => {
                    if (!e.target.dataset.fallback) {
                      e.target.dataset.fallback = 'true';
                      e.target.src = '/images/default_product.svg';
                    }
                  }}
                />
                <div>
                  <div>{product.title}</div>
                  <div className="price-tag">¥{product.price}</div>
                </div>
              </Space>
            </Card>
          </Form.Item>

          <Form.Item
            label="收货地址"
            name="delivery_address"
            rules={[{ required: true, message: '请输入收货地址' }]}
          >
            <Input placeholder="请输入收货地址" />
          </Form.Item>

          <Form.Item label="备注" name="buyer_note">
            <TextArea rows={3} placeholder="给卖家留言（选填）" />
          </Form.Item>

          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setOrderModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                确认下单
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 投诉弹窗 */}
      <Modal
        title="投诉商品/卖家"
        open={complaintModalVisible}
        onCancel={() => {
          setComplaintModalVisible(false);
          complaintForm.resetFields();
        }}
        footer={null}
      >
        <Form form={complaintForm} onFinish={handleSubmitComplaint} layout="vertical">
          <Form.Item label="相关商品">
            <Card size="small">
              <Space>
                <img
                  src={getImageUrl(product?.main_image_url)}
                  alt={product?.title}
                  style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 4 }}
                  onError={(e) => {
                    if (!e.target.dataset.fallback) {
                      e.target.dataset.fallback = 'true';
                      e.target.src = '/images/default_product.svg';
                    }
                  }}
                />
                <div>
                  <div>{product?.title}</div>
                  <div>卖家: {product?.seller_nickname}</div>
                </div>
              </Space>
            </Card>
          </Form.Item>

          <Form.Item
            label="投诉类型"
            name="complaint_type"
            rules={[{ required: true, message: '请选择投诉类型' }]}
          >
            <Select placeholder="请选择投诉类型">
              <Option value="虚假商品">虚假商品</Option>
              <Option value="商品描述不符">商品描述不符</Option>
              <Option value="价格欺诈">价格欺诈</Option>
              <Option value="卖家态度恶劣">卖家态度恶劣</Option>
              <Option value="交易纠纷">交易纠纷</Option>
              <Option value="违规内容">违规内容</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="投诉理由"
            name="reason"
            rules={[{ required: true, message: '请详细描述投诉理由' }]}
          >
            <TextArea
              rows={4}
              placeholder="请详细描述您的投诉理由，以便我们更好地处理..."
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setComplaintModalVisible(false)}>取消</Button>
              <Button type="primary" danger htmlType="submit">
                提交投诉
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProductDetail;