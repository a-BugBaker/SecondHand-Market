/**
 * 商品列表页
 */
import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Select, Input, Slider, Button, Pagination, Empty, Spin, Space } from 'antd';
import { FilterOutlined, ReloadOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/axios';
import ProductCard from '../components/ProductCard';
import './ProductList.css';

const { Option } = Select;

const ProductList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
  });

  // 筛选条件
  const [filters, setFilters] = useState({
    keyword: searchParams.get('keyword') || '',
    category_id: searchParams.get('category_id') ? parseInt(searchParams.get('category_id')) : null,
    min_price: null,
    max_price: null,
    condition: null,
    campus: null,
    sort_by: searchParams.get('sort_by') || 'created_at',
    sort_order: 'DESC',
  });

  const [priceRange, setPriceRange] = useState([0, 10000]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [pagination.page, filters]);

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

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {
        ...filters,
        min_price: priceRange[0] > 0 ? priceRange[0] : null,
        max_price: priceRange[1] < 10000 ? priceRange[1] : null,
        page: pagination.page,
        page_size: pagination.page_size,
      };

      const res = await api.products.search(params);
      if (res.success) {
        setProducts(res.data.products || []);
        setPagination(prev => ({
          ...prev,
          total: res.data.pagination.total,
        }));
      }
    } catch (error) {
      console.error('获取商品列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleReset = () => {
    setFilters({
      keyword: '',
      category_id: null,
      min_price: null,
      max_price: null,
      condition: null,
      campus: null,
      sort_by: 'created_at',
      sort_order: 'DESC',
    });
    setPriceRange([0, 10000]);
    setPagination(prev => ({ ...prev, page: 1 }));
    setSearchParams({});
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="product-list-page">
      <div className="container">
        <Row gutter={24}>
          {/* 左侧筛选栏 */}
          <Col xs={24} md={6}>
            <Card
              title={
                <Space>
                  <FilterOutlined />
                  <span>筛选条件</span>
                </Space>
              }
              extra={
                <Button
                  type="link"
                  size="small"
                  icon={<ReloadOutlined />}
                  onClick={handleReset}
                >
                  重置
                </Button>
              }
              className="filter-card"
            >
              {/* 关键词搜索 */}
              <div className="filter-item">
                <div className="filter-label">关键词</div>
                <Input
                  placeholder="搜索商品..."
                  value={filters.keyword}
                  onChange={(e) => handleFilterChange('keyword', e.target.value)}
                  onPressEnter={fetchProducts}
                />
              </div>

              {/* 商品分类 */}
              <div className="filter-item">
                <div className="filter-label">商品分类</div>
                <Select
                  placeholder="选择分类"
                  value={filters.category_id}
                  onChange={(value) => handleFilterChange('category_id', value)}
                  style={{ width: '100%' }}
                  allowClear
                >
                  {categories
                    .filter(cat => !cat.parent_id)
                    .map(cat => (
                      <Option key={cat.category_id} value={cat.category_id}>
                        {cat.category_name}
                      </Option>
                    ))}
                </Select>
              </div>

              {/* 价格区间 */}
              <div className="filter-item">
                <div className="filter-label">价格区间</div>
                <Slider
                  range
                  min={0}
                  max={10000}
                  step={100}
                  value={priceRange}
                  onChange={setPriceRange}
                  tooltip={{
                    formatter: (value) => `¥${value}`,
                  }}
                />
                <div className="price-range-text">
                  ¥{priceRange[0]} - ¥{priceRange[1]}
                </div>
              </div>

              {/* 新旧程度 */}
              <div className="filter-item">
                <div className="filter-label">新旧程度</div>
                <Select
                  placeholder="选择新旧"
                  value={filters.condition}
                  onChange={(value) => handleFilterChange('condition', value)}
                  style={{ width: '100%' }}
                  allowClear
                >
                  <Option value="全新">全新</Option>
                  <Option value="九成新">九成新</Option>
                  <Option value="八成新">八成新</Option>
                  <Option value="七成新">七成新</Option>
                  <Option value="六成新以下">六成新以下</Option>
                </Select>
              </div>

              {/* 校区 */}
              <div className="filter-item">
                <div className="filter-label">所在校区</div>
                <Select
                  placeholder="选择校区"
                  value={filters.campus}
                  onChange={(value) => handleFilterChange('campus', value)}
                  style={{ width: '100%' }}
                  allowClear
                >
                  <Option value="本部">本部</Option>
                  <Option value="东校区">东校区</Option>
                  <Option value="西校区">西校区</Option>
                </Select>
              </div>

              <Button type="primary" block onClick={fetchProducts}>
                应用筛选
              </Button>
            </Card>
          </Col>

          {/* 右侧商品列表 */}
          <Col xs={24} md={18}>
            {/* 排序栏 */}
            <Card className="sort-bar">
              <div className="sort-bar-content">
                <span className="sort-label">排序方式：</span>
                <Select
                  value={filters.sort_by}
                  onChange={(value) => handleFilterChange('sort_by', value)}
                  style={{ width: 150 }}
                >
                  <Option value="created_at">最新发布</Option>
                  <Option value="price">价格</Option>
                  <Option value="view_count">浏览量</Option>
                </Select>
                <Select
                  value={filters.sort_order}
                  onChange={(value) => handleFilterChange('sort_order', value)}
                  style={{ width: 100, marginLeft: 8 }}
                >
                  <Option value="DESC">降序</Option>
                  <Option value="ASC">升序</Option>
                </Select>
                <span className="product-count">
                  共 {pagination.total} 件商品
                </span>
              </div>
            </Card>

            {/* 商品列表 */}
            <div className="products-container">
              {loading ? (
                <div className="loading-container">
                  <Spin size="large" tip="加载中..." />
                </div>
              ) : products.length > 0 ? (
                <>
                  <Row gutter={[16, 16]}>
                    {products.map((product) => (
                      <Col xs={24} sm={12} lg={8} key={product.product_id}>
                        <ProductCard product={product} />
                      </Col>
                    ))}
                  </Row>

                  {/* 分页 */}
                  <div className="pagination-container">
                    <Pagination
                      current={pagination.page}
                      pageSize={pagination.page_size}
                      total={pagination.total}
                      onChange={handlePageChange}
                      showSizeChanger={false}
                      showTotal={(total) => `共 ${total} 件商品`}
                    />
                  </div>
                </>
              ) : (
                <Empty
                  description="暂无商品"
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              )}
            </div>
          </Col>
        </Row>
      </div>
    </div>
  );
};

export default ProductList;