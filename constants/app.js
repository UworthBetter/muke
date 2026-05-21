/**
 * 应用级别常量配置
 */

// 应用基本信息
export const APP_INFO = {
  NAME: '数字艺术藏品',
  VERSION: '1.0.0',
  DESCRIPTION: '数字艺术藏品展示与收藏小程序',
  AUTHOR: 'Digital Art Team',
  HOMEPAGE: 'https://github.com/your-repo'
}

// TabBar配置
export const TAB_BAR_CONFIG = {
  COLOR: '#999999',
  SELECTED_COLOR: '#FF6B35',
  BACKGROUND_COLOR: '#ffffff',
  BORDER_STYLE: 'black',
  LIST: [
    {
      PAGE_PATH: '/pages/index/index',
      TEXT: '首页',
      ICON_PATH: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/home.png',
      SELECTED_ICON_PATH: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/home-active.png'
    },
    {
      PAGE_PATH: '/pages/art-gallery/index',
      TEXT: '藏品',
      ICON_PATH: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/gallery.png',
      SELECTED_ICON_PATH: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/gallery-active.png'
    },
    {
      PAGE_PATH: '/pages/profile/index',
      TEXT: '我的',
      ICON_PATH: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/profile.png',
      SELECTED_ICON_PATH: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/icons/profile-active.png'
    }
  ]
}

// 窗口配置
export const WINDOW_CONFIG = {
  BACKGROUND_TEXT_STYLE: 'light',
  NAVIGATION_BAR_BACKGROUND_COLOR: '#fff',
  NAVIGATION_BAR_TITLE_TEXT: '数字藏品',
  NAVIGATION_BAR_TEXT_STYLE: 'black',
  NAVIGATION_STYLE: 'custom'
}

// 分包配置
export const SUBPACKAGES = [
  {
    ROOT: 'packages/models',
    NAME: 'models',
    PAGES: ['model-generic-display/index']
  }
]

// 性能配置
export const PERFORMANCE_CONFIG = {
  LAZY_CODE_LOADING: 'requiredComponents',
  RENDERER: 'webview',
  STYLE_VERSION: 'v2',
  COMPONENT_FRAMEWORK: 'glass-easel'
}

// 调试配置
export const DEBUG_CONFIG = {
  ENABLE_LOGGING: false,
  ENABLE_PERFORMANCE_MONITOR: false,
  ENABLE_ERROR_TRACKING: true
}

export default {
  APP_INFO,
  TAB_BAR_CONFIG,
  WINDOW_CONFIG,
  SUBPACKAGES,
  PERFORMANCE_CONFIG,
  DEBUG_CONFIG
}