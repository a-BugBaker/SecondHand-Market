/**
 * 首页
 */
import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Carousel, Statistic, Space, Button, Tag } from 'antd';
import {
  ShoppingOutlined,
  TeamOutlined,
  TransactionOutlined,
  TrophyOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import ProductCard from '../components/ProductCard';
import './Home.css';

const Home = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [latestProducts, setLatestProducts] = useState([]);
  const [hotProducts, setHotProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [stats, setStats] = useState({
    total_products: 0,
    total_users: 0,
    total_orders: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {

     try {
        const statsRes = await api.products.getStatistics();
        if (statsRes.success) {
          setStatistics(statsRes.data || {});
        }
      } catch (error) {
        console.error('获取统计数据失败:', error);
      }
      // 获取最新商品
      const latestRes = await api.products.search({
        sort_by: 'created_at',
        sort_order: 'DESC',
        page_size: 8,
      });
      if (latestRes.success) {
        setLatestProducts(latestRes.data.products || []);
      }

      // 获取热门商品（按浏览量）
      const hotRes = await api.products.search({
        sort_by: 'view_count',
        sort_order: 'DESC',
        page_size: 8,
      });
      if (hotRes.success) {
        setHotProducts(hotRes.data.products || []);
      }

      // 获取分类
      const categoriesRes = await api.products.getCategories();
      if (categoriesRes.success) {
        setCategories(categoriesRes.data || []);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const carouselItems = [
    {
      title: '欢迎来到校园二手交易平台',
      subtitle: '让闲置物品流动起来，让资源得到最大化利用',
      image: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    },
    {
      title: '安全可靠的交易环境',
      subtitle: '学生实名认证，交易更放心',
      image: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    },
    {
      title: '快速便捷的交易体验',
      subtitle: '一键发布，轻松成交',
      image: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    },
  ];

  return (
    <div className="home-page">
      {/* 轮播图 */}
      <div className="hero-section">
        <Carousel autoplay autoplaySpeed={4000}>
          {carouselItems.map((item, index) => (
            <div key={index}>
              <div
                className="carousel-item"
                style={{ background: item.image }}
              >
                <div className="carousel-content">
                  <h1>{item.title}</h1>
                  <p>{item.subtitle}</p>
                  <Space size="large">
                    <Button
                      type="primary"
                      size="large"
                      onClick={() => navigate('/products')}
                    >
                      立即逛逛
                    </Button>
                    <Button
                      size="large"
                      style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', borderColor: '#fff' }}
                      onClick={() => navigate('/publish')}
                    >
                      发布商品
                    </Button>
                  </Space>
                </div>
              </div>
            </div>
          ))}
        </Carousel>
      </div>

      <div className="container">
        {/* 统计数据 */}
        <div className="stats-section">
          <Row gutter={[24, 24]}>
            <Col xs={24} sm={12} md={6}>
              <Card className="stat-card">
                <Statistic
                  title="在售商品"
                  value={statistics.online_products || 0}
                  prefix={<ShoppingOutlined />}
                  valueStyle={{ color: '#3f8600' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card className="stat-card">
                <Statistic
                  title="注册用户"
                  value={statistics.total_users || 0}
                  prefix={<TeamOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card className="stat-card">
                <Statistic
                  title="成交订单"
                  value={statistics.completed_orders || 0}
                  prefix={<TransactionOutlined />}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card className="stat-card">
                <Statistic
                  title="信誉保障"
                  value={100}
                  suffix="%"
                  prefix={<TrophyOutlined />}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
          </Row>
        </div>

        {/* 商品分类 */}
        <div className="categories-section">
          <div className="section-header">
            <h2>商品分类</h2>
          </div>
          <Row gutter={[16, 16]}>
            {categories
              .filter((cat) => !cat.parent_id)
              .map((category) => (
                <Col xs={12} sm={8} md={6} lg={4} key={category.category_id}>
                  <Card
                    hoverable
                    className="category-card"
                    onClick={() =>
                      navigate(`/products?category_id=${category.category_id}`)
                    }
                  >
                    <div className="category-icon">
                      <ShoppingOutlined />
                    </div>
                    <div className="category-name">{category.category_name}</div>
                  </Card>
                </Col>
              ))}
          </Row>
        </div>

        {/* 最新商品 */}
        <div className="products-section">
          <div className="section-header">
            <h2>最新上架</h2>
            <Button
              type="link"
              icon={<RightOutlined />}
              onClick={() => navigate('/products')}
            >
              查看更多
            </Button>
          </div>
          <Row gutter={[16, 16]}>
            {latestProducts.map((product) => (
              <Col xs={24} sm={12} md={8} lg={6} key={product.product_id}>
                <ProductCard product={product} />
              </Col>
            ))}
          </Row>
        </div>

        {/* 热门商品 */}
        <div className="products-section">
          <div className="section-header">
            <h2>
              <TrophyOutlined style={{ color: '#faad14', marginRight: '8px' }} />
              热门商品
            </h2>
            <Button
              type="link"
              icon={<RightOutlined />}
              onClick={() => navigate('/products?sort_by=view_count')}
            >
              查看更多
            </Button>
          </div>
          <Row gutter={[16, 16]}>
            {hotProducts.map((product) => (
              <Col xs={24} sm={12} md={8} lg={6} key={product.product_id}>
                <ProductCard product={product} />
              </Col>
            ))}
          </Row>
        </div>

        {/* 功能特色 */}
        <div className="features-section">
          <Row gutter={[24, 24]}>
            <Col xs={24} md={8}>
              <Card className="feature-card">
                <div className="feature-icon">🔒</div>
                <h3>安全可靠</h3>
                <p>学生实名认证，交易有保障</p>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card className="feature-card">
                <div className="feature-icon">⚡</div>
                <h3>快速便捷</h3>
                <p>一键发布，即时沟通，快速成交</p>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card className="feature-card">
                <div className="feature-icon">♻️</div>
                <h3>绿色环保</h3>
                <p>让闲置物品流动起来，减少浪费</p>
              </Card>
            </Col>
          </Row>
        </div>
      </div>
    </div>
  );
};

export default Home;