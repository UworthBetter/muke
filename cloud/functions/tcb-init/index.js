/**
 * TCB数据初始化云函数
 * 用于初始化藏品数据和测试数据
 */

const cloud = require('wx-server-sdk')
cloud.init()

const db = cloud.database()

exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'ping':
        return {
          success: true,
          message: '云服务连接正常',
          timestamp: new Date().toISOString()
        }
      case 'initCollections':
        return await initCollections()
      case 'addTestData':
        return await addTestData()
      case 'clearTestData':
        return await clearTestData()
      case 'getStats':
        return await getStats()
      default:
        return {
          success: false,
          message: '未知的操作类型'
        }
    }
  } catch (error) {
    console.error('TCB初始化云函数执行错误:', error)
    return {
      success: false,
      message: error.message
    }
  }
}

/**
 * 初始化藏品数据
 */
async function initCollections() {
  try {
    // 检查是否已有数据
    const existing = await db.collection('collections').count()
    
    if (existing.total > 0) {
      return {
        success: true,
        message: `藏品集合已存在，包含 ${existing.total} 条记录`
      }
    }
    
    // 初始藏品数据
    const initialCollections = [
      {
        id: 'model-1',
        type: '3d',
        title: '基础3D模型',
        creator: '技术团队',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/1.jpg',
        priceLabel: '特色功能',
        priceValue: '免费体验',
        modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model.glb',
        description: '这是一个基础的3D模型示例，展示了标准的模型渲染效果',
        author: '技术团队',
        tags: ['基础', '标准'],
        createTime: '2023-01-01',
        fileSize: '1.2MB',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: '2',
        type: 'image',
        title: '抽象之舞',
        creator: '艺术家B',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/2.jpg',
        priceLabel: '当前价',
        priceValue: '¥ 1,888',
        description: '抽象艺术与现代数字技术的完美结合',
        author: '艺术家B',
        tags: ['抽象', '现代'],
        createTime: '2023-02-15',
        edition: '限量100份',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: '3',
        type: 'image',
        title: '数字雕塑',
        creator: '艺术家C',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/3.jpg',
        priceLabel: '当前价',
        priceValue: '¥ 3,500',
        description: '数字雕塑艺术的经典之作',
        author: '艺术家C',
        tags: ['雕塑', '经典'],
        createTime: '2023-03-20',
        edition: '限量50份',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: '4',
        type: 'image',
        title: '海洋之歌',
        creator: '艺术家D',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/4.jpg',
        priceLabel: '当前价',
        priceValue: '¥ 2,200',
        description: '海洋主题的数字艺术作品',
        author: '艺术家D',
        tags: ['海洋', '自然'],
        createTime: '2023-04-10',
        edition: '限量200份',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: '5',
        type: 'image',
        title: '未来城市',
        creator: '艺术家E',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/5.jpg',
        priceLabel: '当前价',
        priceValue: '¥ 2,680',
        description: '未来主义城市景观的数字创作',
        author: '艺术家E',
        tags: ['未来', '城市'],
        createTime: '2023-05-05',
        edition: '限量150份',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: '6',
        type: 'image',
        title: '机械美学',
        creator: '艺术家F',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/6.jpg',
        priceLabel: '当前价',
        priceValue: '¥ 1,999',
        description: '机械与美学的数字融合',
        author: '艺术家F',
        tags: ['机械', '美学'],
        createTime: '2023-06-12',
        edition: '限量80份',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: 'model2',
        type: '3d',
        title: '高级3D模型',
        creator: '开发团队',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/model2-preview.jpg',
        priceLabel: '高级功能',
        priceValue: '专业版 ¥999',
        modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model2.glb',
        description: '这是一个高级的3D模型，展示了复杂的模型渲染效果',
        author: '开发团队',
        tags: ['高级', '复杂'],
        createTime: '2023-06-15',
        fileSize: '2.5MB',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      },
      {
        id: 'model3',
        type: '3d',
        title: '专业3D模型',
        creator: '专业团队',
        image: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/collections/model3-preview.jpg',
        priceLabel: '专业功能',
        priceValue: '企业版 ¥2,999',
        modelPath: 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991/assets/models/model3.glb',
        description: '这是一个专业的3D模型，展示了企业级的模型渲染效果',
        author: '专业团队',
        tags: ['专业', '企业级'],
        createTime: '2023-07-01',
        fileSize: '3.8MB',
        status: 'active',
        viewCount: 0,
        favoriteCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    ]

    // 批量插入数据
    const batchSize = 10
    const batches = []
    
    for (let i = 0; i < initialCollections.length; i += batchSize) {
      const batch = initialCollections.slice(i, i + batchSize)
      batches.push(batch)
    }
    
    let insertedCount = 0
    
    for (const batch of batches) {
      const promises = batch.map(item => 
        db.collection('collections').add({
          data: item
        })
      )
      
      await Promise.all(promises)
      insertedCount += batch.length
    }
    
    return {
      success: true,
      message: `藏品数据初始化完成，插入了 ${insertedCount} 条记录`
    }
    
  } catch (error) {
    console.error('初始化藏品数据失败:', error)
    throw error
  }
}

/**
 * 添加测试数据
 */
async function addTestData() {
  try {
    // 添加一些测试用户行为数据
    const testActions = [
      {
        action: 'view',
        collectionId: 'model-1',
        page: 'homepage',
        timestamp: db.serverDate()
      },
      {
        action: 'view',
        collectionId: '2',
        page: 'art-gallery',
        timestamp: db.serverDate()
      }
    ]
    
    for (const action of testActions) {
      await db.collection('user_actions').add({
        data: action
      })
    }
    
    return {
      success: true,
      message: '测试数据添加完成'
    }
  } catch (error) {
    console.error('添加测试数据失败:', error)
    throw error
  }
}

/**
 * 清空测试数据
 */
async function clearTestData() {
  try {
    // 清空用户行为数据（保留藏品数据）
    const actionsResult = await db.collection('user_actions').get()
    const actionsToDelete = actionsResult.data
    
    if (actionsToDelete.length > 0) {
      const deletePromises = actionsToDelete.map(action =>
        db.collection('user_actions').doc(action._id).remove()
      )
      await Promise.all(deletePromises)
    }
    
    // 清空用户收藏数据
    const favoritesResult = await db.collection('user_favorites').get()
    const favoritesToDelete = favoritesResult.data
    
    if (favoritesToDelete.length > 0) {
      const deletePromises = favoritesToDelete.map(fav =>
        db.collection('user_favorites').doc(fav._id).remove()
      )
      await Promise.all(deletePromises)
    }
    
    return {
      success: true,
      message: `清除了 ${actionsToDelete.length} 条行为记录和 ${favoritesToDelete.length} 条收藏记录`
    }
  } catch (error) {
    console.error('清空测试数据失败:', error)
    throw error
  }
}

/**
 * 获取统计数据
 */
async function getStats() {
  try {
    const collectionsCount = await db.collection('collections').count()
    const favoritesCount = await db.collection('user_favorites').count()
    const actionsCount = await db.collection('user_actions').count()
    
    return {
      success: true,
      data: {
        collections: collectionsCount.total,
        favorites: favoritesCount.total,
        actions: actionsCount.total
      }
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
    throw error
  }
}