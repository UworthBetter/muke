 // 社区数据管理云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云端资源基础URL
const CLOUD_BASE_URL = 'https://cloud1-6g9yfnola1764237-1381446991.tcloudbaseapp.com'

exports.main = async (event, context) => {
  const { action } = event || {}
  const wxContext = cloud.getWXContext()
  
  try {
    switch (action) {
      case 'init':
        return await initCommunityData()
      case 'getPosts':
        return await getPosts(event.data)
      case 'addPost':
        return await addPost(wxContext.OPENID, event.data)
      case 'getComments':
        return await getComments(event.data)
      case 'addComment':
        return await addComment(wxContext.OPENID, event.data)
      default:
        return { success: false, message: 'Unknown action' }
    }
  } catch (error) {
    console.error('社区数据操作失败', error)
    return { success: false, message: error.message }
  }
}

async function initCommunityData() {
  const now = new Date()
  const demoOpenid = 'demo-user'
  
  const posts = [
    {
      _openid: demoOpenid,
      username: '数字艺术爱好者',
      userAvatar: 'cloud://collections/default-avatar.jpg',
      title: '状元郎3D模型：传统文化的数字化重现',
      content: '今天入手了状元郎3D模型，这个作品精细还原了古代科举文化中金榜题名的荣耀时刻。模型细节丰富，从官帽到袍服都考据严谨，非常适合传统文化教育展示！',
      images: ['cloud://collections/zhuangyuanlang_preview.jpg'],
      tags: ['状元郎', '3D模型', '传统文化'],
      likeCount: 42,
      commentCount: 5,
      viewCount: 283,
      createTime: now,
      postTime: '刚刚'
    },
    {
      _openid: 'user-2',
      username: '宋韵文化工作室',
      userAvatar: 'cloud://collections/avatar-2.jpg',
      title: '苏轼3D数字人：千年文豪的当代对话',
      content: '苏轼3D数字人项目已完成！这个作品不仅重现了北宋文豪的外形，更通过AI技术模拟了苏轼豁达洒脱的文人气质。历史形象根据历史记载和画作精确建模。',
      images: ['cloud://collections/sushi_preview.jpg'],
      tags: ['苏轼', '3D数字人', '文化传承'],
      likeCount: 56,
      commentCount: 8,
      viewCount: 342,
      createTime: new Date(now.getTime() - 3600000),
      postTime: '1小时前'
    }
  ]
  
  const comments = [
    {
      _openid: 'user-2',
      postId: '',
      username: '3D模型收藏家',
      userAvatar: 'cloud://collections/avatar-2.jpg',
      content: '太棒了！我也有类似的藏品，我们交流一下吧？',
      likeCount: 5,
      createTime: new Date(now.getTime() - 1800000),
      timeAgo: '30分钟前'
    }
  ]
  
  try {
    // 添加示例数据
    const postIds = []
    for (const post of posts) {
      const result = await db.collection('community_posts').add({ data: post })
      postIds.push(result._id)
    }
    
    // 为第一个帖子添加评论
    const comment = { ...comments[0] }
    comment.postId = postIds[0]
    await db.collection('community_comments').add({ data: comment })
    
    return {
      success: true,
      message: '社区数据初始化成功',
      data: {
        postsCount: posts.length,
        commentsCount: 1
      }
    }
  } catch (error) {
    console.error('初始化失败', error)
    throw error
  }
}

async function getPosts(data = {}) {
  const { page = 1, pageSize = 10 } = data
  
  try {
    const skip = (page - 1) * pageSize
    const result = await db.collection('community_posts')
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    // 转换图片路径为完整URL
    const posts = await Promise.all(result.data.map(async post => {
      // 创建新对象，避免修改原始数据
      const newPost = { ...post }
      
      // 转换用户头像
      if (newPost.userAvatar) {
        if (newPost.userAvatar.startsWith('/')) {
          newPost.userAvatar = `${CLOUD_BASE_URL}${newPost.userAvatar}`
        } else if (newPost.userAvatar.startsWith('cloud://')) {
          // 处理云存储路径 - 生成临时URL
          try {
            const tempUrl = await cloud.getTempFileURL({
              fileList: [newPost.userAvatar]
            });
            if (tempUrl.fileList && tempUrl.fileList.length > 0) {
              newPost.userAvatar = tempUrl.fileList[0].tempFileURL;
              console.log('转换用户头像路径:', newPost.userAvatar, '=>', newPost.userAvatar);
            }
          } catch (error) {
            console.warn('获取用户头像临时URL失败:', error);
            newPost.userAvatar = 'cloud://collections/default-avatar.jpg';
          }
        }
      }
      
      // 转换帖子图片 - 使用临时URL
      if (newPost.images && Array.isArray(newPost.images)) {
        newPost.images = await Promise.all(newPost.images.map(async img => {
          if (img.startsWith('/')) {
            // 替换不存在的图片为默认图片
            if (img.includes('sample-1.jpg') || img.includes('mecha-dragon.jpg')) {
              return `${CLOUD_BASE_URL}/assets/collections/default-preview.jpg`
            }
            return `${CLOUD_BASE_URL}${img}`
          } else if (img.startsWith('cloud://')) {
            // 处理云存储路径 - 生成临时URL
            try {
              const tempUrl = await cloud.getTempFileURL({
                fileList: [img]
              });
              if (tempUrl.fileList && tempUrl.fileList.length > 0) {
                const convertedUrl = tempUrl.fileList[0].tempFileURL;
                console.log('转换图片路径:', img, '=>', convertedUrl);
                return convertedUrl;
              }
            } catch (error) {
              console.warn('获取图片临时URL失败:', error);
              return `${CLOUD_BASE_URL}/assets/collections/default-preview.jpg`
            }
          }
          return img
        }))
      }
      
      return newPost
    }))
    
    return {
      success: true,
      data: posts,
      hasMore: result.data.length >= pageSize
    }
  } catch (error) {
    throw error
  }
}

async function addPost(openid, data) {
  try {
    const postData = {
      _openid: openid,
      ...data,
      likeCount: 0,
      commentCount: 0,
      viewCount: 0,
      createTime: new Date(),
      postTime: '刚刚'
    }
    
    const result = await db.collection('community_posts').add({ data: postData })
    
    return {
      success: true,
      data: {
        _id: result._id,
        ...postData
      }
    }
  } catch (error) {
    throw error
  }
}

async function getComments(data = {}) {
  const { postId, page = 1, pageSize = 10 } = data
  
  if (!postId) {
    return { success: false, message: '帖子ID不能为空' }
  }
  
  try {
    const skip = (page - 1) * pageSize
    const result = await db.collection('community_comments')
      .where({ postId })
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .get()
    
    return {
      success: true,
      data: result.data,
      hasMore: result.data.length >= pageSize
    }
  } catch (error) {
    throw error
  }
}

async function addComment(openid, data) {
  try {
    const commentData = {
      _openid: openid,
      ...data,
      likeCount: 0,
      createTime: new Date(),
      timeAgo: '刚刚'
    }
    
    const result = await db.collection('community_comments').add({ data: commentData })
    
    // 更新帖子的评论数量
    await db.collection('community_posts')
      .doc(data.postId)
      .update({
        data: {
          commentCount: db.command.inc(1)
        }
      })
    
    return {
      success: true,
      data: {
        _id: result._id,
        ...commentData
      }
    }
  } catch (error) {
    throw error
  }
}