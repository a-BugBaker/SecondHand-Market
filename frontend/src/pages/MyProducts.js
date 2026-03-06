/**
 * 我的商品页面
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  Tabs,
  Row,
  Col,
  Button,
  Space,
  Modal,
  message,
  Empty,
  Spin,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import ProductCard from '../components/ProductCard';
import './MyProducts.css';

const MyProducts = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetchMyProducts();
  }, [activeTab]);

  const fetchMyProducts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const res = await api.products.getMyProducts(params);
      if (res.success) {
        setProducts(res.data || []);
      }
    } catch (error) {
      console.error('获取商品列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (productId) => {
    Modal.confirm({
      title: '确认下架',
      content: '确定要下架这件商品吗？下架后商品将不会在市场中展示，但您可以随时重新上架。',
      okText: '确认下架',
      cancelText: '取消',
      onOk: async () => {
        try {
          // 调用后端API下架商品
          const res = await api.products.updateStatus(productId, { status: '已下架' });
          if (res.success) {
            message.success('商品已成功下架');
            fetchMyProducts();
          }
        } catch (error) {
          console.error('下架失败:', error);
          message.error('下架失败，请稍后重试');
        }
      },
    });
  };

  // 重新上架商品
  const handleRelist = (productId) => {
    Modal.confirm({
      title: '确认上架',
      content: '确定要重新上架这件商品吗？',
      okText: '确认上架',
      cancelText: '取消',
      onOk: async () => {
        try {
          const res = await api.products.updateStatus(productId, { status: '已上架' });
          if (res.success) {
            message.success('商品已重新上架');
            fetchMyProducts();
          }
        } catch (error) {
          console.error('上架失败:', error);
          message.error('上架失败，请稍后重试');
        }
      },
    });
  };

  const statusMap = {
    all: '全部',
    '待审核': '待审核',
    '已上架': '已上架',
    '已锁定': '已锁定',
    '已售出': '已售出',
    '已下架': '已下架',
    '审核未通过': '审核未通过',
  };

  const tabItems = Object.keys(statusMap).map((key) => ({
    key: key,
    label: statusMap[key],
    children: (
      <div>
        {loading ? (
          <div className="loading-container">
            <Spin size="large" />
          </div>
        ) : products.length > 0 ? (
          <Row gutter={[16, 16]}>
            {products.map((product) => (
              <Col xs={24} sm={12} md={8} lg={6} key={product.product_id}>
                <div className="my-product-item">
                  <ProductCard product={product} />
                  <div className="product-actions">
                    <Space>
                      {product.status === '已上架' && (
                        <>
                          <Button
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() =>
                              navigate(`/products/edit/${product.product_id}`)
                            }
                          >
                            编辑
                          </Button>
                          <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => handleDelete(product.product_id)}
                          >
                            下架
                          </Button>
                        </>
                      )}
                      {product.status === '已下架' && (
                        <Button
                          size="small"
                          type="primary"
                          onClick={() => handleRelist(product.product_id)}
                        >
                          重新上架
                        </Button>
                      )}
                      {product.status === '审核未通过' && (
                        <div className="reject-reason">
                          未通过原因：{product.reject_reason}
                        </div>
                      )}
                    </Space>
                  </div>
                </div>
              </Col>
            ))}
          </Row>
        ) : (
          <Empty
            description={
              <span>
                还没有商品，
                <a onClick={() => navigate('/publish')}>去发布</a>
              </span>
            }
          />
        )}
      </div>
    ),
  }));

  return (
    <div className="my-products-page">
      <div className="container">
        <Card
          title="我的商品"
          extra={
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/publish')}
            >
              发布商品
            </Button>
          }
        >
          <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
        </Card>
      </div>
    </div>
  );
};

export default MyProducts;