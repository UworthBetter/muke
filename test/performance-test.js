/**
 * 性能测试脚本
 * 用于验证优化后的性能表现
 */

const optimizedCloudManager = require('../utils/optimizedCloudManager')
const optimizedDataService = require('../services/optimizedDataService')
const performanceMonitor = require('../services/performanceMonitor')

async function runPerformanceTests() {
  console.log('🚀 开始性能测试...')
  
  // 启动性能监控
  performanceMonitor.startMonitoring()
  
  try {
    // 测试1: 云服务初始化性能
    console.log('\n📋 测试1: 云服务初始化')
    const initStart = Date.now()
    await optimizedCloudManager.initCloudService()
    const initTime = Date.now() - initStart
    console.log(`初始化耗时: ${initTime}ms`)
    
    // 测试2: 数据查询性能
    console.log('\n📋 测试2: 数据查询性能')
    const queryStart = Date.now()
    const collections = await optimizedDataService.getCollections({ page: 1, pageSize: 10 })
    const queryTime = Date.now() - queryStart
    console.log(`查询耗时: ${queryTime}ms, 返回${collections.length}条记录`)
    
    // 测试3: 缓存性能
    console.log('\n📋 测试3: 缓存性能测试')
    const cacheStart = Date.now()
    const cachedCollections = await optimizedDataService.getCollections({ page: 1, pageSize: 10 })
    const cacheTime = Date.now() - cacheStart
    console.log(`缓存查询耗时: ${cacheTime}ms`)
    console.log(`性能提升: ${((queryTime - cacheTime) / queryTime * 100).toFixed(2)}%`)
    
    // 测试4: 批量查询性能
    console.log('\n📋 测试4: 批量查询性能')
    const batchStart = Date.now()
    const batchQueries = [
      { collectionName: 'collections', options: { limit: 5 } },
      { collectionName: 'user_favorites', options: { limit: 5 } }
    ]
    const batchResults = await optimizedCloudManager.batchQuery(batchQueries)
    const batchTime = Date.now() - batchStart
    console.log(`批量查询耗时: ${batchTime}ms`)
    
    // 测试5: 用户行为记录性能
    console.log('\n📋 测试5: 用户行为记录性能')
    const actionStart = Date.now()
    await optimizedDataService.recordUserAction('test_user', 'view_page', { page: 'test' })
    const actionTime = Date.now() - actionStart
    console.log(`行为记录耗时: ${actionTime}ms`)
    
    // 生成性能报告
    console.log('\n📊 性能测试报告:')
    const report = performanceMonitor.getPerformanceReport()
    console.log(JSON.stringify(report, null, 2))
    
    console.log('\n✅ 性能测试完成!')
    
  } catch (error) {
    console.error('❌ 性能测试失败:', error)
  } finally {
    performanceMonitor.stopMonitoring()
  }
}

// 导出测试函数
module.exports = { runPerformanceTests }

// 如果直接运行此文件，执行测试
if (require.main === module) {
  runPerformanceTests()
}