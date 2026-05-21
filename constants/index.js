/**
 * 常量配置文件统一导出
 */

// 页面路径常量
export const PAGES = {
  // 主包页面
  HOME: '/pages/index/index',
  GALLERY: '/pages/art-gallery/index',
  PROFILE: '/pages/profile/index',
  COLLECTION_DETAIL: '/pages/collection-detail/index',
  MODEL_DISPLAY: '/packages/models/model-generic-display/index',

  // 分包页面
  MODEL_DISPLAY: '/packages/models/model-generic-display/index'
}

// 云函数名称常量
export const CLOUD_FUNCTIONS = {
  COLLECTIONS: 'tcb-collections',
  USER: 'user',
  MODEL_MANAGER: 'model-manager',
  TCB_INIT: 'tcb-init',
  GET_OPEN_ID: 'getOpenId'
}

// 数据库集合名称常量
export const COLLECTIONS = {
  ARTWORK: 'art_collections',
  USER_FAVORITES: 'user_favorites',
  USER_ACTIONS: 'user_actions',
  MODEL_FILES: 'model_files'
}

// API操作类型常量
export const API_ACTIONS = {
  // 藏品操作
  GET_COLLECTION_LIST: 'getList',
  GET_COLLECTION_BY_ID: 'getById',
  SEARCH_COLLECTIONS: 'search',
  GET_HOT_COLLECTIONS: 'getHot',

  // 用户操作
  TOGGLE_FAVORITE: 'toggleFavorite',
  GET_FAVORITES: 'getFavorites',
  RECORD_VIEW: 'recordView',
  GET_USER_STATS: 'getUserStats',

  // 模型操作
  SCAN_MODELS: 'scanModels',
  GET_MODEL_INFO: 'getModelInfo',
  UPDATE_MODEL: 'updateModel'
}

// 缓存键常量
export const CACHE_KEYS = {
  USER_INFO: 'userInfo',
  COLLECTION_LIST: 'collectionList',
  FAVORITE_LIST: 'favoriteList',
  HOT_COLLECTIONS: 'hotCollections',
  MODEL_CACHE: 'modelCache_',
  VIEW_HISTORY: 'viewHistory'
}

// 存储键常量
export const STORAGE_KEYS = {
  USER_SETTINGS: 'userSettings',
  THEME_CONFIG: 'themeConfig',
  LAST_LOGIN: 'lastLogin',
  APP_VERSION: 'appVersion'
}

// 文件路径常量
export const PATHS = {
  ASSETS: {
    ICONS: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/',
    MODELS: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/',
    COLLECTIONS: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/',
    ANIMATION: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/animation/',
    IMAGES: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/images/'
  },
  COMPONENTS: {
    COMMON: '/components/common/',
    BUSINESS: '/components/business/',
    MODEL: '/packages/models/components/'
  }
}

// 状态常量
export const STATUS = {
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
  EMPTY: 'empty',
  PENDING: 'pending',
  COMPLETED: 'completed'
}

// 错误代码常量
export const ERROR_CODES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  API_ERROR: 'API_ERROR',
  AUTH_ERROR: 'AUTH_ERROR',
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  MODEL_LOAD_ERROR: 'MODEL_LOAD_ERROR',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR'
}

// 分享配置常量
export const SHARE_CONFIG = {
  DEFAULT_TITLE: '数字艺术藏品',
  DEFAULT_PATH: '/pages/index/index',
  DEFAULT_IMAGE: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/images/share-default.jpg'
}

// 动画时长常量
export const ANIMATION_DURATION = {
  FAST: 200,
  NORMAL: 300,
  SLOW: 500,
  EXTRA_SLOW: 800
}

// 模型配置常量
export const MODEL_CONFIG = {
  DEFAULT_SCALE: '2.7 2.7 2.7',
  DEFAULT_POSITION: '0 0 0',
  DEFAULT_ROTATION: '0 0 0',
  DEFAULT_CAMERA_POSITION: '0 0 3',
  SUPPORTED_FORMATS: ['.glb', '.gltf']
}

// 导出所有常量
export default {
  PAGES,
  CLOUD_FUNCTIONS,
  COLLECTIONS,
  API_ACTIONS,
  CACHE_KEYS,
  STORAGE_KEYS,
  PATHS,
  STATUS,
  ERROR_CODES,
  SHARE_CONFIG,
  ANIMATION_DURATION,
  MODEL_CONFIG
}