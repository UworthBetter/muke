/**
 * 订单云函数 - orders
 * 支持操作: create / getList / getDetail / updateStatus / cancel
 * 
 * 订单状态流转:
 *   pending_payment → paid → completed
 *   pending_payment → cancelled
 *   paid → completed
 */

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

// ── 订单状态常量 ──────────────────────────────────────────────────────
const ORDER_STATUS = {
  PENDING_PAYMENT: 'pending_payment',  // 待支付
  PAID: 'paid',                        // 已支付
  COMPLETED: 'completed',              // 已完成
  CANCELLED: 'cancelled'               // 已取消
}

// 合法的状态流转
const VALID_STATUS_TRANSITIONS = {
  [ORDER_STATUS.PENDING_PAYMENT]: [ORDER_STATUS.PAID, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PAID]: [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.COMPLETED]: [],
  [ORDER_STATUS.CANCELLED]: []
}

// ── 主入口 ──────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openId = wxContext.OPENID

  if (!openId) {
    return { success: false, error: '无法获取用户身份', data: null }
  }

  const action = event.action || (event.data && event.data.action)
  const data = event.data?.data || event.data || {}

  try {
    let result
    switch (action) {
      case 'create':
        result = await createOrder(data, openId)
        break
      case 'getList':
        result = await getOrderList(data, openId)
        break
      case 'getDetail':
        result = await getOrderDetail(data, openId)
        break
      case 'updateStatus':
        result = await updateOrderStatus(data, openId)
        break
      case 'cancel':
        result = await cancelOrder(data, openId)
        break
      default:
        return { success: false, error: `未知操作: ${action}`, data: null }
    }
    return { success: true, data: result, operation: action }
  } catch (error) {
    console.error(`订单操作 ${action} 失败:`, error)
    return { success: false, error: error.message, data: null }
  }
}

// ── 创建订单 ──────────────────────────────────────────────────────
/**
 * 创建订单流程:
 * 1. 验证所有商品库存
 * 2. 服务端重新计算价格
 * 3. 生成订单号并写入数据库
 * 4. 返回订单信息，由客户端清除对应购物车项
 */
async function createOrder(data, openId) {
  const { items, remark = '' } = data

  // 1. 参数校验
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new Error('订单商品不能为空')
  }

  if (items.length > 50) {
    throw new Error('单笔订单最多包含50件商品')
  }

  // 2. 从数据库获取最新商品信息（服务端价格）
  const collectionIds = items.map(item => item.id).filter(Boolean)
  if (collectionIds.length === 0) {
    throw new Error('商品信息无效')
  }

  // 批量查询藏品（最多20条/次，微信云数据库限制）
  const dbItems = await batchGetCollections(collectionIds)

  if (dbItems.length === 0) {
    throw new Error('商品不存在或已下架')
  }

  // 构建数据库商品映射
  const dbItemMap = {}
  dbItems.forEach(item => {
    // 兼容 _id 和 id 字段
    const key = item._id || item.id
    dbItemMap[key] = item
  })

  // 3. 构建订单项，验证库存，服务端计算价格
  let totalAmount = 0
  const orderItems = []

  for (const item of items) {
    const dbItem = dbItemMap[item.id]

    if (!dbItem) {
      throw new Error(`商品 ${item.id} 不存在或已下架`)
    }

    if (dbItem.status !== 'active') {
      throw new Error(`商品"${dbItem.title || item.id}"已下架`)
    }

    // 解析价格
    const price = parsePrice(dbItem.priceValue)
    const quantity = Math.max(1, Math.min(10, parseInt(item.quantity) || 1))

    // 藏品为限量版时检查库存
    if (dbItem.edition) {
      const stockMatch = dbItem.edition.match(/(\d+)/)
      if (stockMatch) {
        const maxStock = parseInt(stockMatch[1])
        // 查询已售数量
        const soldCount = await getSoldCount(dbItem.id || dbItem._id)
        if (soldCount + quantity > maxStock) {
          throw new Error(`"${dbItem.title}"库存不足，剩余${Math.max(0, maxStock - soldCount)}件`)
        }
      }
    }

    const itemTotal = price * quantity
    totalAmount += itemTotal

    orderItems.push({
      collectionId: dbItem.id || dbItem._id,
      dbId: dbItem._id,
      title: dbItem.title,
      creator: dbItem.creator || dbItem.author || '',
      image: dbItem.image || '',
      type: dbItem.type || 'image',
      price,
      priceValue: dbItem.priceValue || '',
      quantity,
      itemTotal
    })
  }

  // 4. 生成订单号
  const orderNo = generateOrderNo()

  // 5. 创建订单记录
  const orderData = {
    orderNo,
    openId,
    items: orderItems,
    itemCount: orderItems.reduce((sum, item) => sum + item.quantity, 0),
    totalAmount,
    totalAmountText: totalAmount > 0 ? `¥ ${totalAmount.toLocaleString()}` : '免费',
    status: ORDER_STATUS.PENDING_PAYMENT,
    remark,
    createTime: db.serverDate(),
    updateTime: db.serverDate(),
    payTime: null,
    completeTime: null,
    cancelTime: null
  }

  const result = await db.collection('orders').add({ data: orderData })

  // 6. 返回订单信息（含 _id 和订单号，客户端据此清除购物车）
  return {
    orderId: result._id,
    orderNo,
    totalAmount: orderData.totalAmount,
    totalAmountText: orderData.totalAmountText,
    itemCount: orderData.itemCount,
    status: orderData.status,
    items: orderItems.map(item => ({
      collectionId: item.collectionId,
      title: item.title,
      quantity: item.quantity,
      price: item.price
    })),
    // 返回客户端需要清除的购物车商品ID列表
    cartItemIds: items.map(item => item.id)
  }
}

// ── 获取订单列表 ──────────────────────────────────────────────────
async function getOrderList(data, openId) {
  const { page = 1, pageSize = 10, status } = data

  const query = { openId }
  if (status && status !== 'all') {
    query.status = status
  }

  const skip = (page - 1) * pageSize
  const countResult = await db.collection('orders').where(query).count()
  const result = await db.collection('orders')
    .where(query)
    .orderBy('createTime', 'desc')
    .skip(skip)
    .limit(pageSize)
    .get()

  return {
    list: result.data,
    pagination: {
      current: page,
      pageSize,
      total: countResult.total,
      hasNext: skip + pageSize < countResult.total
    }
  }
}

// ── 获取订单详情 ──────────────────────────────────────────────────
async function getOrderDetail(data, openId) {
  const { orderId, orderNo } = data

  if (!orderId && !orderNo) {
    throw new Error('订单ID或订单号不能为空')
  }

  let result
  if (orderId) {
    try {
      result = await db.collection('orders').doc(orderId).get()
    } catch (e) {
      // doc 查询失败，回退到 where 查询
      result = null
    }
  }

  if (!result || !result.data) {
    const query = { openId }
    if (orderNo) query.orderNo = orderNo
    if (orderId) query._id = orderId
    const whereResult = await db.collection('orders').where(query).limit(1).get()
    if (whereResult.data.length === 0) {
      throw new Error('订单不存在')
    }
    result = { data: whereResult.data[0] }
  }

  // 安全校验：确保只能查看自己的订单
  const order = result.data
  if (order.openId !== openId) {
    throw new Error('订单不存在')
  }

  return order
}

// ── 更新订单状态 ──────────────────────────────────────────────────
async function updateOrderStatus(data, openId) {
  const { orderId, newStatus } = data

  if (!orderId || !newStatus) {
    throw new Error('订单ID和目标状态不能为空')
  }

  // 查询订单
  let order
  try {
    const result = await db.collection('orders').doc(orderId).get()
    order = result.data
  } catch (e) {
    throw new Error('订单不存在')
  }

  // 校验归属
  if (order.openId !== openId) {
    throw new Error('订单不存在')
  }

  // 校验状态流转合法性
  const validNext = VALID_STATUS_TRANSITIONS[order.status] || []
  if (!validNext.includes(newStatus)) {
    throw new Error(`订单状态不允许从"${getStatusLabel(order.status)}"变更为"${getStatusLabel(newStatus)}"`)
  }

  // 构建更新数据
  const updateData = {
    status: newStatus,
    updateTime: db.serverDate()
  }

  if (newStatus === ORDER_STATUS.PAID) {
    updateData.payTime = db.serverDate()
  } else if (newStatus === ORDER_STATUS.COMPLETED) {
    updateData.completeTime = db.serverDate()
  } else if (newStatus === ORDER_STATUS.CANCELLED) {
    updateData.cancelTime = db.serverDate()
  }

  await db.collection('orders').doc(orderId).update({ data: updateData })

  return {
    orderId,
    orderNo: order.orderNo,
    oldStatus: order.status,
    newStatus,
    updateTime: new Date().toISOString()
  }
}

// ── 取消订单（快捷方法） ──────────────────────────────────────────
async function cancelOrder(data, openId) {
  return updateOrderStatus({ orderId: data.orderId, newStatus: ORDER_STATUS.CANCELLED }, openId)
}

// ── 辅助函数 ──────────────────────────────────────────────────────

/**
 * 批量获取藏品（绕过微信云数据库20条限制）
 */
async function batchGetCollections(ids) {
  const allItems = []
  const BATCH_SIZE = 20

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE)
    // 尝试 _id 查询
    const r1 = await db.collection('collections').where({ _id: _.in(batch) }).get()
    allItems.push(...r1.data)

    // 查找未命中的 id，回退到 id 字段查询
    const foundIds = new Set(r1.data.map(item => item._id))
    const missed = batch.filter(id => !foundIds.has(id))
    if (missed.length > 0) {
      const r2 = await db.collection('collections').where({ id: _.in(missed), status: 'active' }).get()
      allItems.push(...r2.data)
    }
  }

  return allItems
}

/**
 * 解析价格字符串为数字
 * "¥ 1,888" → 1888
 * "免费体验" → 0
 */
function parsePrice(priceValue) {
  if (!priceValue) return 0
  const match = String(priceValue).match(/[\d,]+\.?\d*/)
  if (!match) return 0
  const price = parseFloat(match[0].replace(/,/g, ''))
  return isNaN(price) ? 0 : price
}

/**
 * 查询藏品已售数量
 */
async function getSoldCount(collectionId) {
  try {
    const result = await db.collection('orders').where({
      'items.collectionId': collectionId,
      status: _.in([ORDER_STATUS.PAID, ORDER_STATUS.COMPLETED])
    }).count()
    return result.total || 0
  } catch (error) {
    console.warn('查询已售数量失败:', error)
    return 0
  }
}

/**
 * 生成订单号: ORD + 年月日时分秒 + 4位随机数
 */
function generateOrderNo() {
  const now = new Date()
  const pad = (n, len = 2) => String(n).padStart(len, '0')
  const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const random = Math.floor(1000 + Math.random() * 9000)
  return `ORD${dateStr}${random}`
}

/**
 * 状态文本映射
 */
function getStatusLabel(status) {
  const labels = {
    [ORDER_STATUS.PENDING_PAYMENT]: '待支付',
    [ORDER_STATUS.PAID]: '已支付',
    [ORDER_STATUS.COMPLETED]: '已完成',
    [ORDER_STATUS.CANCELLED]: '已取消'
  }
  return labels[status] || status
}
