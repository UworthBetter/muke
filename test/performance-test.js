/**
 * 性能测试脚本
 * 用于验证优化后的性能表现
 */

const optimizedCloudManager = require('../utils/optimizedCloudManager')
const optimizedDataService = require('../services/optimizedDataService')
const performanceMonitor = require('../services/performanceMonitor')

function installWxCloudMock() {
  if (typeof global.wx !== 'undefined' && global.wx.cloud) return

  const now = new Date()
  const collections = Array.from({ length: 12 }).map((_, index) => ({
    _id: `collection_${index + 1}`,
    title: `测试藏品 ${index + 1}`,
    description: '用于本地性能测试的藏品数据',
    imageUrl: '/assets/collections/default-preview.jpg',
    category: '3d',
    price: index + 1,
    likes: index,
    views: index * 10,
    createTime: now,
    updateTime: now
  }))

  const userFavorites = collections.slice(0, 5).map((item, index) => ({
    _id: `favorite_${index + 1}`,
    userId: 'test_user',
    collectionId: item._id,
    createTime: now
  }))

  const data = {
    collections,
    user_favorites: userFavorites
  }

  const command = {
    in(values) {
      return { __op: 'in', values }
    }
  }

  function matchesQuery(item, query) {
    return Object.keys(query || {}).every((key) => {
      const expected = query[key]
      if (expected && expected.__op === 'in') {
        return expected.values.includes(item[key])
      }
      return item[key] === expected
    })
  }

  function createQuery(collectionName, query = {}) {
    const state = {
      collectionName,
      query,
      projection: null,
      orderBy: null,
      offset: 0,
      limit: null
    }

    const api = {
      where(nextQuery) {
        state.query = nextQuery || {}
        return api
      },
      field(projection) {
        state.projection = projection
        return api
      },
      orderBy(field, order) {
        state.orderBy = { field, order }
        return api
      },
      skip(offset) {
        state.offset = offset || 0
        return api
      },
      limit(limit) {
        state.limit = limit
        return api
      },
      async get() {
        let rows = (data[state.collectionName] || []).filter((item) => matchesQuery(item, state.query))

        if (state.orderBy) {
          const direction = state.orderBy.order === 'asc' ? 1 : -1
          rows = rows.slice().sort((a, b) => {
            if (a[state.orderBy.field] === b[state.orderBy.field]) return 0
            return a[state.orderBy.field] > b[state.orderBy.field] ? direction : -direction
          })
        }

        rows = rows.slice(state.offset)
        if (state.limit !== null) {
          rows = rows.slice(0, state.limit)
        }

        return { data: rows }
      }
    }

    return api
  }

  global.wx = {
    cloud: {
      init() {},
      database() {
        return {
          command,
          collection(name) {
            return {
              where(query) {
                return createQuery(name, query)
              },
              limit(limit) {
                return createQuery(name).limit(limit)
              }
            }
          }
        }
      },
      async callFunction({ name, data }) {
        return {
          result: {
            success: true,
            name,
            data
          }
        }
      }
    }
  }
}

async function runPerformanceTests() {
  console.log('🚀 开始性能测试...')
  installWxCloudMock()
  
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
    const improvement = queryTime > 0
      ? `${((queryTime - cacheTime) / queryTime * 100).toFixed(2)}%`
      : '基准查询过快，跳过百分比计算'
    console.log(`缓存查询耗时: ${cacheTime}ms`)
    console.log(`性能提升: ${improvement}`)
    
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
