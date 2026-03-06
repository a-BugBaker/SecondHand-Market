/**
 * 商品卡片组件
 */
import React from 'react';
import { Card, Tag, Avatar, Space } from 'antd';
import { EyeOutlined, HeartOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getImageUrl } from '../utils/imageUtils';
import './ProductCard.css';

const { Meta } = Card;

const ProductCard = ({ product }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/products/${product.product_id}`);
  };

  // 状态标签颜色映射
  const conditionColors = {
    '全新': 'blue',
    '九成新': 'green',
    '八成新': 'cyan',
    '七成新': 'orange',
    '六成新以下': 'red',
  };

  return (
    <Card
      hoverable
      className="product-card"
      cover={
        <div className="product-card-cover" onClick={handleClick}>
          <img
            alt={product.title}
            src={getImageUrl(product.main_image_url)}
            onError={(e) => {
              // 防止无限循环
              if (!e.target.dataset.fallback) {
                e.target.dataset.fallback = 'true';
                e.target.src = '/images/default_product.svg';
              }
            }}
          />
          <div className="product-card-overlay">
            <Tag color={conditionColors[product.condition]}>{product.condition}</Tag>
          </div>
        </div>
      }
      onClick={handleClick}
    >
      <Meta
        title={
          <div className="product-card-title text-ellipsis-2">{product.title}</div>
        }
        description={
          <div className="product-card-info">
            <div className="price-tag">¥{product.price}</div>
            <div className="product-card-meta">
              <Space size="middle">
                <span>
                  <EyeOutlined /> {product.view_count || 0}
                </span>
                <span>
                  <HeartOutlined /> {product.favorite_count || 0}
                </span>
              </Space>
            </div>
            <div className="product-card-seller">
              <Avatar
                size="small"
                src={product.seller_avatar}
                icon={<UserOutlined />}
              />
              <span className="seller-name">{product.seller_nickname}</span>
              {product.seller_certification === '已认证' && (
                <Tag color="gold" style={{ marginLeft: 'auto' }}>
                  已认证
                </Tag>
              )}
            </div>
          </div>
        }
      />
    </Card>
  );
};

export default ProductCard;