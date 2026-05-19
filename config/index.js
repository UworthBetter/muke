/**
 * 项目统一配置文件
 * 整合所有配置项，便于维护和扩展
 */

const ENV_ID = 'cloud1-6g9yfnola1764237'
const REGION = 'ap-shanghai'

module.exports = {
  // 云开发配置
  cloud: {
    tcb: {
      envId: ENV_ID,
      region: REGION,
      traceUser: true
    },
    functions: {
      timeout: 15,
      memorySize: 256,
      runtime: 'Nodejs18.15'
    },
    storage: {
      envId: ENV_ID,
      domain: `${ENV_ID}-1381446991.tcloudbaseapp.com`
    }
  },

  // 小程序基本信息
  app: {
    name: '数字艺术藏品',
    version: '1.0.0',
    description: '数字艺术藏品展示与收藏小程序'
  },

  // API接口配置
  api: {
    collections: {
      getList: 'unified-api',
      getById: 'unified-api',
      search: 'unified-api',
      getHot: 'unified-api'
    },
    user: {
      toggleFavorite: 'unified-api',
      getFavorites: 'unified-api',
      recordView: 'unified-api',
      getUserStats: 'unified-api'
    },
    community: {
      getComments: 'unified-api',
      addComment: 'unified-api',
      addReply: 'unified-api',
      toggleLike: 'unified-api'
    },
    orders: {
      create: 'orders',
      getList: 'orders',
      getDetail: 'orders',
      updateStatus: 'orders',
      cancel: 'orders'
    }
  },

  // 模型文件配置
  models: {
    basePath: '/assets/models/',
    supportedFormats: ['.glb', '.gltf'],
    // xr-frame 环境资源路径（微信官方示例）
    envPath: 'https://mmbizwxaminiprogram-1258344707.cos.ap-guangzhou.myqcloud.com/xr-frame/demo/env-footprint/data.json',
    defaultConfig: {
      position: '0 0 0',
      scale: '2.7 2.7 2.7',
      rotation: '0 0 0',
      cameraPosition: '0 0 3'
    }
  },

  /**
   * 将 cloud:// 路径统一转换为可下载的 HTTPS URL
   * 优先使用静态托管路径 assets/models/
   */
  resolveCloudModelUrl(cloudPath) {
    if (!cloudPath || !cloudPath.startsWith('cloud://')) return cloudPath;
    const match = /^cloud:\/\/[^/]+\/(.+)$/.exec(cloudPath);
    if (!match) return '';
    const filePath = match[1].replace(/^models\//, 'assets/models/');
    const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
    return `https://${this.cloud.storage.domain}/${encodedPath}`;
  },

  // 性能优化配置
  performance: {
    cache: {
      enabled: true,
      ttl: 300000 // 5分钟
    },
    preload: {
      enabled: true,
      criticalResources: ['/assets/models/model.glb']
    },
    lazyLoad: {
      enabled: true,
      threshold: 0.1
    }
  },

  // 错误处理配置
  errorHandling: {
    retry: {
      maxAttempts: 3,
      delay: 1000
    },
    timeout: {
      apiCall: 10000,
      modelLoad: 30000
    },
    fallback: {
      enabled: true,
      useLocalData: true
    }
  },

  // 常量配置
  constants: {
    PAGE_SIZE: {
      collections: 12,
      hotModels: 6,
      comments: 10
    },
    SORT_OPTIONS: {
      newest: 'createTime',
      priceAsc: 'priceValue',
      priceDesc: 'priceValue',
      popularity: 'createTime'
    },
    COLLECTION_TYPES: {
      all: 'all',
      model3d: '3d',
      image: 'image',
      video: 'video'
    }
  }
}