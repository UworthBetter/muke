const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { action } = event

  try {
    switch (action) {
      case 'ping':
        return { success: true, message: '云服务连接正常', timestamp: new Date().toISOString() }
      case 'initDatabase':
        return await initDatabase()
      case 'initCollections':
        return await initCollections()
      case 'getStats':
        return await getStats()
      case 'clearTestData':
        return await clearTestData()
      default:
        return { success: false, message: '未知的操作类型' }
    }
  } catch (error) {
    console.error('tcb-init 错误:', error)
    return { success: false, message: error.message }
  }
}

const REQUIRED_COLLECTIONS = [
  'collections', 'users', 'comments', 'replies',
  'user_likes', 'user_favorites', 'user_actions',
  'user_access_logs', 'community_posts'
]

async function initDatabase() {
  const results = {}

  for (const name of REQUIRED_COLLECTIONS) {
    try {
      const count = await db.collection(name).count()
      results[name] = { exists: true, count: count.total }
    } catch (e) {
      results[name] = { exists: false, count: 0 }
    }
  }

  return { success: true, data: results }
}

async function initCollections() {
  // 清空现有数据
  try {
    const existing = await db.collection('collections').get()
    if (existing.data.length > 0) {
      await Promise.all(existing.data.map(item =>
        db.collection('collections').doc(item._id).remove()
      ))
    }
  } catch (e) { /* 集合可能不存在 */ }

  const envId = 'cloud1-6g9yfnola1764237'
  const storageBase = `cloud://${envId}.636c-${envId}-1381446991`

  const collections = [
    {
      id: 'nianhuawawa', type: '3d', title: '年画娃娃',
      creator: '非遗传承人',
      image: `${storageBase}/model_preview/年画娃娃.png`,
      priceLabel: '非遗数字藏品', priceValue: '¥ 288',
      modelPath: `${storageBase}/models/年画娃娃.glb`,
      description: '年画娃娃是中国传统年画中的经典形象，寓意吉祥如意、福气满满。此数字藏品采用3D建模技术，将传统年画艺术与现代数字技术相结合。',
      author: '非遗传承人',
      tags: ['非遗', '年画', '传统文化', '3D'],
      createTime: '2025-10-19', fileSize: '15.6MB', edition: '限量500份',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'nianhuamenshen', type: '3d', title: '年画门神',
      creator: '非遗传承人',
      image: `${storageBase}/model_preview/年画门神.png`,
      priceLabel: '非遗数字藏品', priceValue: '¥ 388',
      modelPath: `${storageBase}/models/年画门神.glb`,
      description: '年画门神是中国传统民间艺术的重要组成部分，守护家宅平安。此藏品以精细的3D建模还原了传统门神的威严形象。',
      author: '非遗传承人',
      tags: ['非遗', '门神', '守护', '3D'],
      createTime: '2025-10-19', fileSize: '95.8MB', edition: '限量300份',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'wusong', type: '3d', title: '武松',
      creator: '非遗传承人',
      image: `${storageBase}/model_preview/武松.png`,
      priceLabel: '水浒英雄系列', priceValue: '¥ 268',
      modelPath: `${storageBase}/models/武松.glb`,
      description: '武松，水浒传中的打虎英雄，此藏品以3D数字艺术形式重现了这位传奇人物的英勇气概。',
      author: '非遗传承人',
      tags: ['水浒', '英雄', '武松', '3D'],
      createTime: '2025-10-18', fileSize: '11.3MB', edition: '限量200份',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'zhuangyuanlang', type: '3d', title: '状元郎',
      creator: '非遗传承人',
      image: `${storageBase}/model_preview/状元郎.png`,
      priceLabel: '科举文化系列', priceValue: '¥ 228',
      modelPath: `${storageBase}/models/状元郎.glb`,
      description: '状元郎象征着学业有成、金榜题名。此藏品以精致的3D造型展现了古代科举文化中状元的风采。',
      author: '非遗传承人',
      tags: ['科举', '状元', '学业', '3D'],
      createTime: '2025-10-18', fileSize: '10.5MB', edition: '限量200份',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'muguiying', type: '3d', title: '穆桂英',
      creator: '非遗传承人',
      image: `${storageBase}/model_preview/年画门神.png`,
      priceLabel: '巾帼英雄系列', priceValue: '¥ 358',
      modelPath: `${storageBase}/models/穆桂英.glb`,
      description: '穆桂英是中国古代巾帼英雄的代表，此藏品以3D数字艺术形式展现了这位女将军的飒爽英姿。',
      author: '非遗传承人',
      tags: ['巾帼', '英雄', '穆桂英', '3D'],
      createTime: '2025-10-18', fileSize: '27.5MB', edition: '限量150份',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'sushi', type: '3d', title: '苏轼',
      creator: '非遗传承人',
      image: `${storageBase}/model_preview/苏轼.png`,
      priceLabel: '文人雅士系列', priceValue: '¥ 298',
      modelPath: `${storageBase}/models/苏轼.glb`,
      description: '苏轼，北宋大文豪，此藏品以3D数字艺术形式再现了这位文学巨匠的儒雅风范。',
      author: '非遗传承人',
      tags: ['文人', '苏轼', '宋朝', '3D'],
      createTime: '2025-10-18', fileSize: '11.1MB', edition: '限量200份',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'model-basic', type: '3d', title: '基础3D模型',
      creator: '技术团队',
      image: `${storageBase}/community_preview/default-preview.jpg`,
      priceLabel: '体验藏品', priceValue: '免费体验',
      modelPath: `${storageBase}/models/model.glb`,
      description: '基础3D模型展示，适合新手体验3D藏品的查看和交互功能。',
      author: '技术团队',
      tags: ['体验', '基础', '3D'],
      createTime: '2025-10-18', fileSize: '677KB', edition: '不限量',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    },
    {
      id: 'model-advanced', type: '3d', title: '进阶3D模型',
      creator: '技术团队',
      image: `${storageBase}/community_preview/default-preview.jpg`,
      priceLabel: '展示藏品', priceValue: '免费体验',
      modelPath: `${storageBase}/models/model2.glb`,
      description: '进阶3D模型展示，具有更复杂的几何结构和材质效果。',
      author: '技术团队',
      tags: ['展示', '进阶', '3D'],
      createTime: '2025-10-18', fileSize: '437KB', edition: '不限量',
      status: 'active', viewCount: 0, favoriteCount: 0, likes: 0,
      createdAt: db.serverDate(), updatedAt: db.serverDate()
    }
  ]

  let insertedCount = 0
  for (const item of collections) {
    await db.collection('collections').add({ data: item })
    insertedCount++
  }

  return { success: true, message: `藏品数据初始化完成，插入了 ${insertedCount} 条记录` }
}

async function getStats() {
  const stats = {}
  const collections = ['collections', 'users', 'comments', 'replies',
    'user_likes', 'user_favorites', 'user_actions', 'user_access_logs', 'community_posts']

  for (const name of collections) {
    try {
      const count = await db.collection(name).count()
      stats[name] = count.total
    } catch (e) {
      stats[name] = -1
    }
  }

  return { success: true, data: stats }
}

async function clearTestData() {
  const cleanable = ['user_actions', 'user_favorites', 'user_access_logs', 'user_likes']
  const results = {}

  for (const name of cleanable) {
    try {
      const existing = await db.collection(name).get()
      if (existing.data.length > 0) {
        await Promise.all(existing.data.map(item =>
          db.collection(name).doc(item._id).remove()
        ))
      }
      results[name] = { cleared: existing.data.length }
    } catch (e) {
      results[name] = { error: e.message }
    }
  }

  return { success: true, data: results }
}
