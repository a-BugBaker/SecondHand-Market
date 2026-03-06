/**
 * Axios配置 - API请求封装
 */
import axios from 'axios';
import { message } from 'antd';

// 创建axios实例
const instance = axios.create({
  baseURL: 'http://localhost:5000/api',  // 后端API地址
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器 - 添加Token
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 统一处理错误
instance.interceptors.response.use(
  (response) => {
    const res = response.data;

    // 如果后端返回success字段
    if (res.success === false) {
      message.error(res.message || '请求失败');
      return Promise.reject(new Error(res.message || '请求失败'));
    }

    return res;
  },
  (error) => {
    console.error('API Error:', error);

    if (error.response) {
      const { status, data } = error.response;

      switch (status) {
        case 401:
          message.error('未授权，请重新登录');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
          break;
        case 403:
          message.error('权限不足');
          break;
        case 404:
          message.error('请求的资源不存在');
          break;
        case 500:
          message.error('服务器错误');
          break;
        default:
          message.error(data?.message || '请求失败');
      }
    } else if (error.request) {
      message.error('网络错误，请检查网络连接');
    } else {
      message.error('请求配置错误');
    }

    return Promise.reject(error);
  }
);

export default instance;

// API接口封装
export const api = {
  // 认证相关
  auth: {
    register: (data) => instance.post('/auth/register', data),
    login: (data) => instance.post('/auth/login', data),
    adminLogin: (data) => instance.post('/auth/admin/login', data),
  },

  // 商品相关
  products: {
    search: (params) => instance.get('/products/search', { params }),
    getDetail: (id) => instance.get(`/products/${id}`),
    publish: (data) => instance.post('/products/publish', data),
    getMyProducts: (params) => instance.get('/products/my-products', { params }),
    updateStatus: (id, data) => instance.put(`/products/${id}/status`, data),
    toggleFavorite: (id) => instance.post(`/products/${id}/favorite`),
    getCategories: () => instance.get('/products/categories'),
    getStatistics: () => instance.get('/products/statistics'),
  },

  // 订单相关
  orders: {
    create: (data) => instance.post('/orders/create', data),
    getMyOrders: (params) => instance.get('/orders/my-orders', { params }),
    getDetail: (id) => instance.get(`/orders/${id}`),
    updateStatus: (id, data) => instance.put(`/orders/${id}/status`, data),
    submitReview: (id, data) => instance.post(`/orders/${id}/review`, data),
  },

  // 通知相关
  notifications: {
    getList: (params) => instance.get('/notifications', { params }),
    markAsRead: (id) => instance.put(`/notifications/${id}/read`),
    markAllAsRead: () => instance.put('/notifications/read-all'),
  },

  // 求购相关
  wantads: {
    getList: (params) => instance.get('/wantads', { params }),
    publish: (data) => instance.post('/wantads/publish', data),
    getMyWantads: () => instance.get('/wantads/my-wantads'),
  },

  // 管理员相关
  admin: {
    getDashboard: () => instance.get('/admin/dashboard'),
    getPendingProducts: () => instance.get('/admin/products/pending'),
    auditProduct: (id, data) => instance.post(`/admin/products/${id}/audit`, data),
    getUsers: (params) => instance.get('/admin/users', { params }),
    updateUserStatus: (id, data) => instance.put(`/admin/users/${id}/status`, data),
    getComplaints: (params) => instance.get('/admin/complaints', { params }),
    handleComplaint: (id, data) => instance.post(`/admin/complaints/${id}/handle`, data),
  },

  // 投诉相关
  complaints: {
    submit: (data) => instance.post('/complaints/submit', data),
    getMy: () => instance.get('/complaints/my'),
  },

  // 图片上传相关
  upload: {
    uploadImage: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return instance.post('/upload/image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
    },
    uploadImages: (files) => {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });
      return instance.post('/upload/images', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
    },
    deleteImage: (imageId) => instance.delete(`/upload/images/${imageId}`),
    getConfig: () => instance.get('/upload/config'),
  },
};