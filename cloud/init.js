/**
 * 云开发初始化脚本
 * 用于初始化云数据库和创建集合
 */

// 初始化云开发环境
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 初始化藏品数据集合
 */
async function initCollections() {
  try {
    // 检查集合是否存在
    const collections = await db.collection('collections').get()
    console.log('藏品集合已存在，包含', collections.data.length, '条记录')
    return collections.data
  } catch (error) {
    // 集合不存在，创建并初始化数据
    console.log('创建藏品集合...')
    
    // 初始藏品数据
    const cloudBasePath = 'cloud://cloud1-6g9yfnola1764237.636c-cloud1-6g9yfnola1764237-1381446991'
    const initialCollections = [
      {
        id: 'model-1',
        type: '3d',
        title: '基础3D模型',
        creator: '技术团队',
        image: `${cloudBasePath}/assets/collections/1.jpg`,
        priceLabel: '特色功能',
        priceValue: '免费体验',
        modelPath: `${cloudBasePath}/assets/models/model.glb`,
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
        image: `${cloudBasePath}/assets/collections/2.jpg`,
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
      }
      // 可以继续添加更多初始数据...
    ]

    // 批量插入数据
    const result = await db.collection('collections').add({
      data: initialCollections
    })
    
    console.log('藏品集合初始化完成，插入', result.length, '条记录')
    return initialCollections
  }
}

/**
 * 创建用户收藏集合
 */
async function initUserFavorites() {
  try {
    await db.collection('user_favorites').get()
    console.log('用户收藏集合已存在')
  } catch (error) {
    console.log('创建用户收藏集合...')
    // 集合会自动创建，无需特殊操作
  }
}

/**
 * 创建用户行为记录集合
 */
async function initUserActions() {
  try {
    await db.collection('user_actions').get()
    console.log('用户行为集合已存在')
  } catch (error) {
    console.log('创建用户行为集合...')
  }
}

/**
 * 创建订单集合
 */
async function initOrders() {
  try {
    await db.collection('orders').get()
    console.log('订单集合已存在')
  } catch (error) {
    console.log('创建订单集合...')
  }
}

// 执行初始化
async function main() {
  console.log('开始初始化云数据库...')
  
  await initCollections()
  await initUserFavorites()
  await initUserActions()
  await initOrders()
  
  console.log('云数据库初始化完成')
}

module.exports = {
  main,
  initCollections,
  initUserFavorites,
  initUserActions,
  initOrders
}
