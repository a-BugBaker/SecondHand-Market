/**
 * 图片URL工具函数
 * 统一处理所有图片URL的转换
 */

// 后端API地址
const API_BASE_URL = 'http://localhost:5000';

/**
 * 获取完整的图片URL
 * @param {string} url - 原始图片URL
 * @param {string} defaultImage - 默认图片路径
 * @returns {string} 完整的图片URL
 */
export const getImageUrl = (url, defaultImage = '/images/default_product.svg') => {
  // 如果没有URL，返回默认图片
  if (!url || url === '') {
    return defaultImage;
  }
  
  // 如果是默认图片路径，直接返回
  if (url === '/images/default_product.png' || url === '/images/default_product.svg' || url === '/images/default_avatar.png' || url === '/images/default_avatar.svg') {
    return defaultImage;
  }
  
  // 🔧 修复：检测是否是错误存储的JSON字符串（以 { 开头）
  if (typeof url === 'string' && url.trim().startsWith('{')) {
    console.warn('检测到错误的图片URL格式（JSON字符串），使用默认图片');
    return defaultImage;
  }
  
  // 🔧 修复：检测是否是对象类型
  if (typeof url === 'object') {
    console.warn('检测到错误的图片URL格式（对象），使用默认图片');
    return defaultImage;
  }
  
  // 如果URL以/uploads开头，需要添加完整的API路径
  if (url.startsWith('/uploads')) {
    return `${API_BASE_URL}/api/upload${url.replace('/uploads', '')}`;
  }
  
  // 如果已经是完整的URL（http或https开头），直接返回
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // 其他情况，假设是相对路径
  return url;
};

/**
 * 获取用户头像URL
 * @param {string} url - 原始头像URL
 * @returns {string} 完整的头像URL
 */
export const getAvatarUrl = (url) => {
  return getImageUrl(url, '/images/default_avatar.svg');
};

export default {
  getImageUrl,
  getAvatarUrl,
};
