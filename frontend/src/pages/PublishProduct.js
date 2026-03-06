/**
 * 发布商品页
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Upload,
  Switch,
  message,
  Steps,
  Spin,
} from 'antd';
import { PlusOutlined, InboxOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import { getImageUrl } from '../utils/imageUtils';
import './PublishProduct.css';

const { TextArea } = Input;
const { Option } = Select;
const { Dragger } = Upload;

const PublishProduct = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    fetchCategories();
  }, []);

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

  const handleSubmit = async (values) => {
  setLoading(true);
  try {
    // ✅ 使用状态中的 imageUrl，而不是 form 表单的值
    // 因为 Upload 组件可能会把整个文件对象存入表单
    const actualImageUrl = imageUrl || '/images/default_product.svg';
    
    const submitData = {
      category_id: parseInt(values.category_id),
      title: values.title,
      description: values.description,
      price: parseFloat(values.price),
      original_price: values.original_price ? parseFloat(values.original_price) : null,
      condition: values.condition,
      main_image_url: actualImageUrl,  // 使用状态中的URL
      campus: values.campus,
      location: values.location,
      is_negotiable: values.is_negotiable ? true : false
    };

    console.log('提交的数据:', submitData);

    const res = await api.products.publish(submitData);
    if (res.success) {
      message.success('商品发布成功，等待管理员审核！');
      navigate('/my-products');
    }
  } catch (error) {
    console.error('发布失败:', error);
  } finally {
    setLoading(false);
  }
};

  const steps = [
    {
      title: '基本信息',
      description: '填写商品基本信息',
    },
    {
      title: '详细描述',
      description: '完善商品详情',
    },
    {
      title: '确认发布',
      description: '检查并提交',
    },
  ];

  // 图片上传处理
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('只能上传图片文件！');
      return false;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('图片大小不能超过5MB！');
      return false;
    }

    setUploading(true);
    try {
      const res = await api.upload.uploadImage(file);
      if (res.success) {
        const uploadedUrl = res.data.url;
        setImageUrl(uploadedUrl);
        form.setFieldsValue({ main_image_url: uploadedUrl });
        message.success('图片上传成功！');
      }
    } catch (error) {
      message.error('图片上传失败！');
      console.error('上传失败:', error);
    } finally {
      setUploading(false);
    }
    return false; // 阻止自动上传
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    maxCount: 1,
    listType: 'picture-card',
    showUploadList: false,
    beforeUpload: handleUpload,
  };

  return (
    <div className="publish-product-page">
      <div className="container">
        <Card title="发布商品" className="publish-card">
          <Steps current={currentStep} items={steps} style={{ marginBottom: 32 }} />

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            initialValues={{
              is_negotiable: false,
              condition: '九成新',
              campus: '本部',
            }}
          >
            {/* 基本信息 */}
            <div style={{ display: currentStep === 0 ? 'block' : 'none' }}>
              <Form.Item
                label="商品标题"
                name="title"
                rules={[
                  { required: true, message: '请输入商品标题' },
                  { max: 100, message: '标题不能超过100字' },
                ]}
              >
                <Input
                  placeholder="请输入商品标题（简洁明了）"
                  showCount
                  maxLength={100}
                />
              </Form.Item>

              <Form.Item
                label="商品分类"
                name="category_id"
                rules={[{ required: true, message: '请选择商品分类' }]}
              >
                <Select placeholder="请选择商品分类">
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
                label="商品价格"
                name="price"
                rules={[
                  { required: true, message: '请输入商品价格' },
                  { type: 'number', min: 0.01, message: '价格必须大于0' },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="请输入价格"
                  prefix="¥"
                  precision={2}
                  min={0.01}
                />
              </Form.Item>

              <Form.Item label="原价（选填）" name="original_price">
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="原价（可不填）"
                  prefix="¥"
                  precision={2}
                  min={0}
                />
              </Form.Item>

              <Form.Item
                label="新旧程度"
                name="condition"
                rules={[{ required: true, message: '请选择新旧程度' }]}
              >
                <Select>
                  <Option value="全新">全新</Option>
                  <Option value="九成新">九成新</Option>
                  <Option value="八成新">八成新</Option>
                  <Option value="七成新">七成新</Option>
                  <Option value="六成新以下">六成新以下</Option>
                </Select>
              </Form.Item>

              <Form.Item
                label="是否可议价"
                name="is_negotiable"
                valuePropName="checked"
              >
                <Switch checkedChildren="可议价" unCheckedChildren="一口价" />
              </Form.Item>
            </div>

            {/* 详细描述 */}
            <div style={{ display: currentStep === 1 ? 'block' : 'none' }}>
              <Form.Item
                label="商品描述"
                name="description"
                rules={[
                  { required: true, message: '请输入商品描述' },
                  { max: 2000, message: '描述不能超过2000字' },
                ]}
              >
                <TextArea
                  rows={8}
                  placeholder="请详细描述商品的特点、使用情况、购买时间等信息"
                  showCount
                  maxLength={2000}
                />
              </Form.Item>

              <Form.Item
                label="商品图片"
                name="main_image_url"
                extra="建议上传清晰的实物图片，最多1张"
              >
                <Upload {...uploadProps}>
                  {imageUrl ? (
                    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                      <img
                        src={getImageUrl(imageUrl)}
                        alt="商品图片"
                        style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }}
                      />
                      <Button
                        type="text"
                        danger
                        style={{ position: 'absolute', top: 0, right: 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setImageUrl('');
                          form.setFieldsValue({ main_image_url: '' });
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  ) : (
                    <div style={{ padding: '20px', textAlign: 'center' }}>
                      {uploading ? (
                        <div>
                          <Spin />
                          <p>上传中...</p>
                        </div>
                      ) : (
                        <div>
                          <PlusOutlined style={{ fontSize: '32px' }} />
                          <p>点击上传商品图片</p>
                          <p style={{ fontSize: '12px', color: '#999' }}>
                            支持 JPG、PNG 格式，大小不超过5MB
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </Upload>
              </Form.Item>

              <Form.Item
                label="所在校区"
                name="campus"
                rules={[{ required: true, message: '请选择所在校区' }]}
              >
                <Select>
                  <Option value="本部">本部</Option>
                  <Option value="东校区">东校区</Option>
                  <Option value="西校区">西校区</Option>
                </Select>
              </Form.Item>

              <Form.Item
                label="交易地点"
                name="location"
                rules={[{ required: true, message: '请输入交易地点' }]}
              >
                <Input placeholder="如：南门、宿舍楼下等" />
              </Form.Item>
            </div>

            {/* 确认发布 */}
            <div style={{ display: currentStep === 2 ? 'block' : 'none' }}>
              <Card
                title="请确认以下信息"
                type="inner"
                style={{ marginBottom: 24 }}
              >
                <div className="confirm-info">
                  <p>
                    <strong>商品标题：</strong>
                    {form.getFieldValue('title')}
                  </p>
                  <p>
                    <strong>价格：</strong>¥{form.getFieldValue('price')}
                    {form.getFieldValue('is_negotiable') && '（可议价）'}
                  </p>
                  <p>
                    <strong>新旧程度：</strong>
                    {form.getFieldValue('condition')}
                  </p>
                  <p>
                    <strong>交易地点：</strong>
                    {form.getFieldValue('campus')} - {form.getFieldValue('location')}
                  </p>
                  <p>
                    <strong>商品描述：</strong>
                    {form.getFieldValue('description')}
                  </p>
                </div>
              </Card>

              <div className="publish-tips">
                <h4>📢 发布须知</h4>
                <ul>
                  <li>请确保商品信息真实有效，禁止发布违禁品</li>
                  <li>商品发布后需等待管理员审核，审核通过后才会上架</li>
                  <li>请保持联系方式畅通，以便买家联系</li>
                  <li>成交后请及时确认订单状态</li>
                </ul>
              </div>
            </div>

            {/* 步骤导航按钮 */}
            <Form.Item style={{ marginTop: 32 }}>
              <div className="steps-action">
                {currentStep > 0 && (
                  <Button onClick={() => setCurrentStep(currentStep - 1)}>
                    上一步
                  </Button>
                )}
                {currentStep < steps.length - 1 && (
                  <Button type="primary" onClick={() => setCurrentStep(currentStep + 1)}>
                    下一步
                  </Button>
                )}
                {currentStep === steps.length - 1 && (
                  <Button type="primary" htmlType="submit" loading={loading}>
                    确认发布
                  </Button>
                )}
              </div>
            </Form.Item>
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default PublishProduct;