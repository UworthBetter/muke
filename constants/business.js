/**
 * 业务相关常量配置
 */

// 藏品状态
export const COLLECTION_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
  DELETED: 'deleted'
}

// 藏品分类
export const COLLECTION_CATEGORIES = {
  ALL: 'all',
  CHARACTER: 'character',
  SCENE: 'scene',
  PROP: 'prop',
  ANIMAL: 'animal',
  ARCHITECTURE: 'architecture',
  ABSTRACT: 'abstract'
}

// 藏品分类映射
export const CATEGORY_MAP = {
  all: '全部',
  character: '角色',
  scene: '场景',
  prop: '道具',
  animal: '动物',
  architecture: '建筑',
  abstract: '抽象'
}

// 用户角色
export const USER_ROLES = {
  VISITOR: 'visitor',
  USER: 'user',
  MEMBER: 'member',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin'
}

// 用户角色映射
export const ROLE_MAP = {
  visitor: '访客',
  user: '用户',
  member: '会员',
  admin: '管理员',
  super_admin: '超级管理员'
}

// 操作类型
export const ACTION_TYPES = {
  VIEW: 'view',
  LIKE: 'like',
  FAVORITE: 'favorite',
  SHARE: 'share',
  DOWNLOAD: 'download',
  COMMENT: 'comment'
}

// 操作类型映射
export const ACTION_MAP = {
  view: '浏览',
  like: '点赞',
  favorite: '收藏',
  share: '分享',
  download: '下载',
  comment: '评论'
}

// 模型文件状态
export const MODEL_FILE_STATUS = {
  UPLOADING: 'uploading',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  ARCHIVED: 'archived'
}
// 订单状态
export const ORDER_STATUS = {
  PENDING_PAYMENT: 'pending_payment',  // 待支付
  PAID: 'paid',                        // 已支付
  COMPLETED: 'completed',              // 已完成
  CANCELLED: 'cancelled'               // 已取消
}

// 订单状态映射
export const ORDER_STATUS_MAP = {
  pending_payment: '待支付',
  paid: '已支付',
  completed: '已完成',
  cancelled: '已取消'
}


// 排序选项
export const SORT_OPTIONS = {
  LATEST: 'latest',
  POPULAR: 'popular',
  NAME: 'name',
  CREATE_TIME: 'createTime',
  UPDATE_TIME: 'updateTime'
}

// 排序选项映射
export const SORT_MAP = {
  latest: '最新',
  popular: '热门',
  name: '名称',
  createTime: '创建时间',
  updateTime: '更新时间'
}

// 分页配置
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 50,
  DEFAULT_PAGE: 1
}

// 搜索配置
export const SEARCH_CONFIG = {
  MIN_KEYWORD_LENGTH: 1,
  MAX_KEYWORD_LENGTH: 50,
  DEBOUNCE_DELAY: 300,
  SUGGESTION_LIMIT: 5
}

// 缓存配置
export const CACHE_CONFIG = {
  DEFAULT_TTL: 5 * 60 * 1000, // 5分钟
  COLLECTION_LIST_TTL: 10 * 60 * 1000, // 10分钟
  HOT_COLLECTIONS_TTL: 30 * 60 * 1000, // 30分钟
  USER_INFO_TTL: 60 * 60 * 1000, // 1小时
  MODEL_CACHE_TTL: 24 * 60 * 60 * 1000 // 24小时
}

// 文件上传配置
export const UPLOAD_CONFIG = {
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_FORMATS: ['glb', 'gltf', 'obj', 'fbx'],
  CHUNK_SIZE: 1024 * 1024, // 1MB
  MAX_CONCURRENT_UPLOADS: 3
}

// 3D模型配置
export const MODEL_3D_CONFIG = {
  DEFAULT_CAMERA_POSITION: { x: 0, y: 0, z: 3 },
  DEFAULT_CAMERA_TARGET: { x: 0, y: 0, z: 0 },
  DEFAULT_LIGHT_INTENSITY: 1.0,
  DEFAULT_AMBIENT_INTENSITY: 0.4,
  AUTO_ROTATE_SPEED: 0.5,
  ZOOM_SPEED: 1.0,
  PAN_SPEED: 1.0
}

// 主题配置
export const THEME_CONFIG = {
  LIGHT: {
    PRIMARY_COLOR: '#FF6B35',
    BACKGROUND_COLOR: '#ffffff',
    TEXT_COLOR: '#333333',
    BORDER_COLOR: '#e5e5e5'
  },
  DARK: {
    PRIMARY_COLOR: '#FF6B35',
    BACKGROUND_COLOR: '#1a1a1a',
    TEXT_COLOR: '#ffffff',
    BORDER_COLOR: '#404040'
  }
}

export default {
  COLLECTION_STATUS,
  COLLECTION_CATEGORIES,
  CATEGORY_MAP,
  USER_ROLES,
  ROLE_MAP,
  ACTION_TYPES,
  ACTION_MAP,
  MODEL_FILE_STATUS,
  SORT_OPTIONS,
  SORT_MAP,
  PAGINATION,
  SEARCH_CONFIG,
  CACHE_CONFIG,
  UPLOAD_CONFIG,
  MODEL_3D_CONFIG,
  THEME_CONFIG
}