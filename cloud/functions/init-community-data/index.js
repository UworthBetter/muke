// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 社区数据初始化云函数
 */
exports.main = async (event, context) => {
  console.log('社区数据初始化开始', event)
  
  const { action } = event || {}
  const wxContext = cloud.getWXContext()
  
  try {
    switch (action) {
      case 'init-sample-data':
        return await initSampleData()
      case 'clear-data':
        return await clearData()
      case 'get-stats':
        return await getStats()
      default:
        return {
          success: false,
          message: 'Unknown action'
        }
    }
  } catch (error) {
    console.error('社区数据初始化失败', error)
    return {
      success: false,
      message: '操作失败',
      error: error.message
    }
  }
}

async function initSampleData() {
  const now = new Date()
  const openid = 'demo-openid'
  
  const posts = [
    {
      _openid: openid,
      username: '数字艺术爱好者',
      userAvatar: '/assets/images/default-avatar.jpg',
      title: '我的第一个数字藏品收藏',
      content: '今天入手了我的第一个数字藏品，是一件非常精美的3D模型艺术品！',
      images: [
        '/assets/collections/default-preview.jpg'
      ],
      tags: ['数字藏品', '3D模型'],
      likeCount: 28,
      commentCount: 12,
      viewCount: 156,
      createTime: now
    },
    {
      _openid: 'user-2',
      username: '3D模型收藏家',
      userAvatar: '/assets/images/avatar-2.jpg',
      title: '分享一个超酷的机械龙模型',
      content: '刚入手的这个机械龙3D模型真的太震撼了！',
      images: [
        '/assets/collections/default-preview.jpg'
      ],
      tags: ['3D模型', '机械龙'],
      likeCount: 42,
      commentCount: 18,
      viewCount: 283,
      createTime: new Date(now.getTime() - 3600000)
    }
  ]
  
  const comments = [
    {
      _openid: 'user-2',
      postId: '',
      username: '3D模型收藏家',
      userAvatar: '/assets/images/avatar-2.jpg',
      content: '太棒了！我也有类似的藏品，我们交流一下吧？',
      likeCount: 5,
      createTime: new Date(now.getTime() - 1800000)
    }
  ]
  
  try {
    // 清除现有数据
    await db.collection('posts').where({}).remove()
    await db.collection('comments').where({}).remove()
    
    // 添加示例数据
    for (const post of posts) {
      const result = await db.collection('posts').add({
        data: post
      })
      
      // 添加评论
      comments[0].postId = result._id
      await db.collection('comments').add({
        data: comments[0]
      })
    }
    
    console.log('社区数据初始化完成')
    
    return {
      success: true,
      message: '社区数据初始化成功',
      data: {
        postsCount: posts.length,
        commentsCount: comments.length
      }
    }
    
  } catch (error) {
    console.error('初始化失败', error)
    throw error
  }
}

async function clearData() {
  try {
    await db.collection('posts').where({}).remove()
    await db.collection('comments').where({}).remove()
    
    return {
      success: true,
      message: '社区数据清除成功'
    }
  } catch (error) {
    throw error
  }
}

async function getStats() {
  try {
    const postsCount = await db.collection('posts').count()
    const commentsCount = await db.collection('comments').count()
    
    return {
      success: true,
      message: '统计信息获取成功',
      data: {
        postsCount: postsCount.total,
        commentsCount: commentsCount.total
      }
    }
  } catch (error) {
    throw error
  }
}