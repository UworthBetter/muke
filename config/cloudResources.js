/**
 * 云端资源配置
 * 存储已上传到CloudBase静态托管的资源URL
 */

const config = require('./index')

// 云端静态资源基础URL - 使用统一配置
const CLOUD_BASE_URL = `https://${config.cloud.storage.domain}`

// 云存储路径前缀 - 从配置派生
const CLOUD_STORAGE_PREFIX = `cloud://${config.cloud.tcb.envId}.${config.cloud.storage.envId}-${config.cloud.tcb.envId}`

// 图片资源路径
const images = {
  // Logo和二维码
  logo: `${CLOUD_BASE_URL}/assets/logo.png`,
  qrcode: `${CLOUD_BASE_URL}/assets/qrcode.png`,
  
  // 藏品预览图
  collections: {
    defaultPreview: `${CLOUD_BASE_URL}/assets/collections/default-preview.jpg`,
    sushiPreview: `${CLOUD_BASE_URL}/assets/collections/sushi-preview.jpg`,
    zhuangyuanlangPreview: `${CLOUD_BASE_URL}/assets/collections/zhuangyuanlang-preview.jpg`,
    // 年画系列预览图
    nianhuamenshenPreview: `${CLOUD_STORAGE_PREFIX}/assets/community_preview/nianhuamenshen.jpg`,
    nianhuawawaPreview: `${CLOUD_STORAGE_PREFIX}/assets/community_preview/nianhuawawa.jpg`,
    // 使用实际存在的图片作为替代
    sample1: `${CLOUD_BASE_URL}/assets/collections/default-preview.jpg`,
    mechaDragon: `${CLOUD_BASE_URL}/assets/collections/default-preview.jpg`
  },
  
  // 社区预览图
  community: {
    zhuangyuanlangPreview: `${CLOUD_BASE_URL}/assets/community_preview/zhuangyuanlang_preview.jpg`,
    sushiPreview: `${CLOUD_BASE_URL}/assets/community_preview/sushi_preview.jpg`
  },
  
  // 默认头像 - 使用静态托管URL，避免临时URL获取问题
  defaultAvatar: `${CLOUD_BASE_URL}/assets/images/default-avatar.jpg`,
  avatar2: `${CLOUD_BASE_URL}/assets/images/avatar-2.jpg`,
  avatar3: `${CLOUD_BASE_URL}/assets/images/avatar-3.jpg`
}

// 图标资源路径
const icons = {
  // 功能图标
  blindbox: `${CLOUD_BASE_URL}/assets/icons/blindbox.png`,
  category: `${CLOUD_BASE_URL}/assets/icons/category.png`,
  invite: `${CLOUD_BASE_URL}/assets/icons/invite.png`,
  synthesis: `${CLOUD_BASE_URL}/assets/icons/synthesis.png`
}

// 3D模型资源路径（静态托管 assets/models/）
const models = {
  zhuangyuanlang: `${CLOUD_BASE_URL}/assets/models/%E7%8A%B6%E5%85%83%E9%83%8E.glb`,
  defaultModel: `${CLOUD_BASE_URL}/assets/models/model.glb`,
  muguiying: `${CLOUD_BASE_URL}/assets/models/%E7%A9%86%E6%A1%82%E8%8B%B1.glb`,
  nianhuamenshen: `${CLOUD_BASE_URL}/assets/models/%E5%B9%B4%E7%94%BB%E9%97%A8%E7%A5%9E.glb`,
  nianhuawawa: `${CLOUD_BASE_URL}/assets/models/%E5%B9%B4%E7%94%BB%E5%A8%83%E5%A8%83.glb`,
  sushi: `${CLOUD_BASE_URL}/assets/models/%E8%8B%8F%E8%BD%BC.glb`,
  wusong: `${CLOUD_BASE_URL}/assets/models/%E6%AD%A6%E6%9D%BE.glb`
}

/**
 * 获取云端资源URL
 * @param {string} type 资源类型 (images, icons, models)
 * @param {string} name 资源名称
 * @returns {string} 资源URL
 */
function getCloudUrl(type, name) {
  const resourceMap = {
    images,
    icons,
    models
  }
  
  if (resourceMap[type] && resourceMap[type][name]) {
    return resourceMap[type][name]
  }
  
  console.warn(`资源不存在: ${type}.${name}`)
  return ''
}

/**
 * 获取藏品预览图URL
 * @param {string} collectionId 藏品ID
 * @returns {string} 预览图URL
 */
function getCollectionPreviewUrl(collectionId) {
  // 根据藏品ID返回对应的预览图
  const previewMap = {
    // 传统藏品预览图
    'zhuangyuanlang': images.collections.zhuangyuanlangPreview,
    'sushi': images.collections.sushiPreview,
    'nianhuamenshen': images.collections.nianhuamenshenPreview,
    'nianhuawawa': images.collections.nianhuawawaPreview,
    
    // 通用藏品ID映射
    'default': images.collections.defaultPreview,
    'sample-1': images.collections.sample1,
    'mecha-dragon': images.collections.mechaDragon,
    
    // 年画系列
    'nianhua': images.collections.nianhuamenshenPreview, // 默认年画使用门神图
    'men-shen': images.collections.nianhuamenshenPreview,
    'wa-wa': images.collections.nianhuawawaPreview,
    
    // 更多藏品ID映射
    'collection-1': images.collections.defaultPreview,
    'collection-2': images.collections.defaultPreview,
    'collection-3': images.collections.defaultPreview
  }
  
  // 如果有直接映射，返回对应的预览图
  if (previewMap[collectionId]) {
    return previewMap[collectionId];
  }
  
  // 如果没有直接映射，尝试从collectionId推断
  if (collectionId) {
    // 检查collectionId是否包含特定关键词
    if (collectionId.includes('nianhua') || collectionId.includes('年画')) {
      return images.collections.nianhuamenshenPreview;
    }
    
    if (collectionId.includes('men-shen') || collectionId.includes('门神')) {
      return images.collections.nianhuamenshenPreview;
    }
    
    if (collectionId.includes('wa-wa') || collectionId.includes('娃娃')) {
      return images.collections.nianhuawawaPreview;
    }
    
    if (collectionId.includes('zhuangyuanlang') || collectionId.includes('状元郎')) {
      return images.collections.zhuangyuanlangPreview;
    }
    
    if (collectionId.includes('sushi') || collectionId.includes('苏轼')) {
      return images.collections.sushiPreview;
    }
  }
  
  // 所有情况都不匹配，返回默认预览图
  return images.collections.defaultPreview;
}

/**
 * 根据collectionId从云存储获取预览图
 * @param {string} collectionId 藏品ID
 * @returns {string} 云存储预览图路径
 */
function getCloudCollectionPreviewUrl(collectionId) {
  // 使用统一配置中的环境ID
  const envId = config.cloud.tcb.envId
  const bucketId = config.cloud.storage.envId
  
  // 基础云存储路径
  const cloudBasePath = `cloud://${envId}.${bucketId}-${envId}/assets/collections`
  
  // 根据collectionId构建云存储路径
  const fileName = `${collectionId}-preview.jpg`
  const cloudPath = `${cloudBasePath}/${fileName}`
  
  console.log(`构建的云存储路径: ${cloudPath}`)
  return cloudPath
}

/**
 * 获取3D模型URL
 * @param {string} modelId 模型ID
 * @returns {string} 模型URL
 */
function getModelUrl(modelId) {
  const modelMap = {
    'zhuangyuanlang': models.zhuangyuanlang,
    'muguiying': models.muguiying,
    'nianhuamenshen': models.nianhuamenshen,
    'nianhuawawa': models.nianhuawawa,
    'sushi': models.sushi,
    'wusong': models.wusong,
    'default': models.defaultModel
  }

  return modelMap[modelId] || models.defaultModel
}

module.exports = {
  CLOUD_BASE_URL,
  CLOUD_STORAGE_PREFIX,
  images,
  icons,
  models,
  getCloudUrl,
  getCollectionPreviewUrl,
  getCloudCollectionPreviewUrl,
  getModelUrl
}
