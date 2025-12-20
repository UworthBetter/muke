/**
 * 藏品预览图辅助函数
 * 用于处理collectionId与预览图的映射关系
 */

const cloudResources = require('../config/cloudResources');

/**
 * 根据collectionId生成云存储路径
 * @param {string} collectionId 藏品ID
 * @returns {string} 云存储路径
 */
function getCloudStoragePath(collectionId) {
  // 环境ID和存储桶信息
  const envId = 'cloud1-6g9yfnola1764237';
  const bucketId = '636c-cloud1-6g9yfnola1764237-1381446991';
  
  // 基础云存储路径
  const cloudBasePath = `cloud://${envId}.${bucketId}/assets/collections`;
  
  // 根据collectionId构建文件名
  const fileName = `${collectionId}-preview.jpg`;
  const cloudPath = `${cloudBasePath}/${fileName}`;
  
  console.log(`生成的云存储路径: ${cloudPath}`);
  return cloudPath;
}

/**
 * 根据collectionId生成预览图的多个可能路径
 * @param {string} collectionId 藏品ID
 * @returns {Array} 可能的预览图路径列表
 */
function generatePreviewPaths(collectionId) {
  if (!collectionId) {
    return [cloudResources.images.collections.defaultPreview];
  }
  
  // 环境ID和存储桶信息
  const envId = 'cloud1-6g9yfnola1764237';
  const bucketId = '636c-cloud1-6g9yfnola1764237-1381446991';
  
  // 构建可能的路径列表，按优先级排序
  const paths = [
    // 1. 云存储assets/collections中的专用预览图
    getCloudStoragePath(collectionId),
    
    // 2. 云存储community_preview中的预览图（兼容旧数据）
    `cloud://${envId}.${bucketId}/assets/community_preview/${collectionId}.jpg`,
    `cloud://${envId}.${bucketId}/assets/community_preview/${collectionId}-preview.jpg`,
    
    // 3. 特殊情况的预览图路径
    ...getSpecialCasePaths(collectionId),
    
    // 4. 默认预览图（兜底）
    cloudResources.images.collections.defaultPreview
  ];
  
  return paths;
}

/**
 * 根据collectionId获取特殊情况的预览图路径
 * @param {string} collectionId 藏品ID
 * @returns {Array} 特殊情况的预览图路径列表
 */
function getSpecialCasePaths(collectionId) {
  const specialPaths = [];
  
  // 处理年画系列的特殊情况
  if (collectionId.includes('nianhua') || collectionId.includes('年画')) {
    specialPaths.push(cloudResources.images.collections.nianhuamenshenPreview);
  }
  
  if (collectionId.includes('men-shen') || collectionId.includes('门神')) {
    specialPaths.push(cloudResources.images.collections.nianhuamenshenPreview);
  }
  
  if (collectionId.includes('wa-wa') || collectionId.includes('娃娃')) {
    specialPaths.push(cloudResources.images.collections.nianhuawawaPreview);
  }
  
  // 处理其他已知的藏品ID
  if (collectionId.includes('zhuangyuanlang') || collectionId.includes('状元郎')) {
    specialPaths.push(cloudResources.images.collections.zhuangyuanlangPreview);
  }
  
  if (collectionId.includes('sushi') || collectionId.includes('苏轼')) {
    specialPaths.push(cloudResources.images.collections.sushiPreview);
  }
  
  return specialPaths;
}

/**
 * 批量获取多个collectionId的预览图路径
 * @param {Array} collectionIds 藏品ID列表
 * @returns {Object} 藏品ID到预览图路径的映射
 */
function batchGetPreviewPaths(collectionIds) {
  const result = {};
  
  collectionIds.forEach(collectionId => {
    result[collectionId] = {
      paths: generatePreviewPaths(collectionId),
      preferredPath: getCloudStoragePath(collectionId)
    };
  });
  
  return result;
}

/**
 * 检查collectionId是否为已知的有效ID
 * @param {string} collectionId 藏品ID
 * @returns {boolean} 是否为有效ID
 */
function isValidCollectionId(collectionId) {
  if (!collectionId || typeof collectionId !== 'string') {
    return false;
  }
  
  // 已知的有效collectionId列表
  const knownIds = [
    'zhuangyuanlang', 'sushi', 'nianhuamenshen', 'nianhuawawa',
    'nianhua', 'men-shen', 'wa-wa', 'default', 'sample-1', 'mecha-dragon'
  ];
  
  // 检查是否在已知列表中
  if (knownIds.includes(collectionId)) {
    return true;
  }
  
  // 检查是否包含已知前缀
  if (collectionId.includes('nianhua') || 
      collectionId.includes('men-shen') || 
      collectionId.includes('wa-wa') ||
      collectionId.includes('zhuangyuanlang') ||
      collectionId.includes('sushi')) {
    return true;
  }
  
  return false;
}

module.exports = {
  getCloudStoragePath,
  generatePreviewPaths,
  getSpecialCasePaths,
  batchGetPreviewPaths,
  isValidCollectionId
};