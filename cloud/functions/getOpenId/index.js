/**
 * 获取用户OpenId云函数
 * 用于小程序端获取当前用户的唯一标识
 */

const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 云函数入口函数
exports.main = async (event, context) => {
  const startTime = Date.now()
  
  try {
    // 获取微信上下文
    const wxContext = cloud.getWXContext()
    
    if (!wxContext || !wxContext.OPENID) {
      return {
        success: false,
        error: '无法获取用户OpenId'
      }
    }

    // 记录用户访问日志
    await _recordAccessLog(wxContext.OPENID, wxContext.APPID, event)

    const duration = Date.now() - startTime
    console.log(`getOpenId 执行成功，耗时: ${duration}ms`)

    return {
      success: true,
      data: {
        openid: wxContext.OPENID,
        unionid: wxContext.UNIONID,
        appid: wxContext.APPID,
        env: wxContext.ENV
      },
      timestamp: new Date().toISOString(),
      duration: duration,
      requestId: context.REQUEST_ID
    }

  } catch (error) {
    console.error('getOpenId 执行失败:', error)
    
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      requestId: context.REQUEST_ID
    }
  }
}

/**
 * 记录用户访问日志
 * @private
 */
async function _recordAccessLog(openId, appId, eventData = {}) {
  try {
    const db = cloud.database()
    
    // 记录访问日志
    await db.collection('user_access_logs').add({
      data: {
        openid: openId,
        appId: appId,
        accessTime: new Date(),
        eventType: 'get_openid',
        eventData: eventData,
        userAgent: eventData.userAgent || '',
        source: eventData.source || 'unknown',
        timestamp: new Date().toISOString(),
        createTime: new Date()
      }
    })

    // 更新统计信息
    await db.collection('user_access_stats').add({
      data: {
        openid: openId,
        appId: appId,
        accessType: 'get_openid',
        accessTime: new Date(),
        date: new Date().toISOString().split('T')[0], // 只保留日期部分
        hour: new Date().getHours(),
        timestamp: new Date().toISOString(),
        createTime: new Date()
      }
    })

    console.log('用户访问日志记录成功:', { 
      openId: openId.substring(0, 8) + '***',
      appId: appId 
    })

  } catch (error) {
    console.warn('记录用户访问日志失败:', error)
    // 不抛出错误，避免影响主要功能
  }
}