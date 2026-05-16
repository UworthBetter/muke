/**
 * 购物车管理器
 * 支持本地存储和云端同步
 */

const logger = require('./logger').createPageLogger('CartManager')
const CART_STORAGE_KEY = 'shopping_cart'

class CartManager {
  constructor() {
    this.cartItems = []
    this._loadFromStorage()
  }

  /**
   * 从本地存储加载购物车
   */
  _loadFromStorage() {
    try {
      const cartData = wx.getStorageSync(CART_STORAGE_KEY)
      if (cartData && Array.isArray(cartData)) {
        this.cartItems = cartData
        logger.debug('从本地存储加载购物车:', this.cartItems.length, '件商品')
      }
    } catch (error) {
      logger.error('加载购物车失败:', error)
      this.cartItems = []
    }
  }

  /**
   * 保存购物车到本地存储
   */
  _saveToStorage() {
    try {
      wx.setStorageSync(CART_STORAGE_KEY, this.cartItems)
      logger.debug('购物车已保存到本地存储')
    } catch (error) {
      logger.error('保存购物车失败:', error)
    }
  }

  /**
   * 添加商品到购物车
   * @param {Object} collection - 藏品对象
   * @returns {Object} {success: boolean, message: string, count: number}
   */
  addToCart(collection) {
    if (!collection || !collection.id) {
      return { success: false, message: '无效的藏品信息', count: 0 }
    }

    // 检查是否已在购物车中
    const existingIndex = this.cartItems.findIndex(item => item.id === collection.id)

    if (existingIndex > -1) {
      // 已存在，增加数量
      this.cartItems[existingIndex].quantity += 1
      this._saveToStorage()

      logger.info('购物车商品数量增加:', collection.title)
      return {
        success: true,
        message: '商品数量已更新',
        count: this.cartItems[existingIndex].quantity,
        isNew: false
      }
    }

    // 不存在，添加新商品
    const cartItem = {
      id: collection.id,
      title: collection.title,
      creator: collection.creator,
      image: collection.image,
      priceLabel: collection.priceLabel || '价格',
      priceValue: collection.priceValue || '待定',
      type: collection.type,
      quantity: 1,
      addedAt: Date.now()
    }

    this.cartItems.push(cartItem)
    this._saveToStorage()

    logger.info('商品已加入购物车:', collection.title)
    return {
      success: true,
      message: '已加入购物车',
      count: 1,
      isNew: true
    }
  }

  /**
   * 从购物车移除商品
   * @param {string} collectionId - 藏品ID
   * @returns {boolean}
   */
  removeFromCart(collectionId) {
    const index = this.cartItems.findIndex(item => item.id === collectionId)

    if (index === -1) {
      return false
    }

    this.cartItems.splice(index, 1)
    this._saveToStorage()

    logger.info('商品已从购物车移除:', collectionId)
    return true
  }

  /**
   * 更新商品数量
   * @param {string} collectionId - 藏品ID
   * @param {number} quantity - 新数量
   * @returns {boolean}
   */
  updateQuantity(collectionId, quantity) {
    const item = this.cartItems.find(item => item.id === collectionId)

    if (!item) {
      return false
    }

    if (quantity <= 0) {
      return this.removeFromCart(collectionId)
    }

    item.quantity = quantity
    this._saveToStorage()
    return true
  }

  /**
   * 检查商品是否在购物车中
   * @param {string} collectionId - 藏品ID
   * @returns {boolean}
   */
  isInCart(collectionId) {
    return this.cartItems.some(item => item.id === collectionId)
  }

  /**
   * 获取商品在购物车中的数量
   * @param {string} collectionId - 藏品ID
   * @returns {number}
   */
  getQuantity(collectionId) {
    const item = this.cartItems.find(item => item.id === collectionId)
    return item ? item.quantity : 0
  }

  /**
   * 获取购物车所有商品
   * @returns {Array}
   */
  getCartItems() {
    return [...this.cartItems]
  }

  /**
   * 获取购物车商品数量
   * @returns {number}
   */
  getCartCount() {
    return this.cartItems.reduce((total, item) => total + item.quantity, 0)
  }

  /**
   * 清空购物车
   */
  clearCart() {
    this.cartItems = []
    this._saveToStorage()
    logger.info('购物车已清空')
  }

  /**
   * 获取购物车总金额（解析价格字符串）
   * @returns {Object} {totalText: string, hasNumericPrice: boolean}
   */
  getCartTotal() {
    let total = 0
    let hasNumericPrice = false

    this.cartItems.forEach(item => {
      if (item.priceValue) {
        // 尝试解析价格数字
        const priceMatch = item.priceValue.match(/[\d,]+\.?\d*/)
        if (priceMatch) {
          const price = parseFloat(priceMatch[0].replace(/,/g, ''))
          if (!isNaN(price)) {
            total += price * item.quantity
            hasNumericPrice = true
          }
        }
      }
    })

    return {
      totalText: hasNumericPrice ? `¥ ${total.toLocaleString()}` : '待确认',
      hasNumericPrice,
      total
    }
  }
}

// 创建单例实例
const cartManager = new CartManager()

module.exports = cartManager
