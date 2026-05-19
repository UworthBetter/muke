// 购物车页面逻辑
const cartManager = require('../../utils/cartManager')
const logger = require('../../utils/logger').createPageLogger('Cart')
const config = require('../../config/index.js')

Page({
  data: {
    cartItems: [],
    cartCount: 0,
    cartTotal: '¥ 0',
    isEmpty: true,
    isEditing: false,
    selectedItems: [],
    selectAll: false
  },

  onLoad() {
    logger.debug('购物车页面加载')
  },

  onShow() {
    this._loadCartData()
  },

  /**
   * 加载购物车数据
   */
  _loadCartData() {
    const cartItems = cartManager.getCartItems()
    const cartTotal = cartManager.getCartTotal()
    const cartCount = cartManager.getCartCount()

    // 为每个商品添加选中状态
    const itemsWithSelection = cartItems.map(item => ({
      ...item,
      selected: true
    }))

    this.setData({
      cartItems: itemsWithSelection,
      cartCount,
      cartTotal: cartTotal.totalText,
      isEmpty: cartItems.length === 0,
      selectedItems: cartItems.map(item => item.id),
      selectAll: true
    })
  },

  /**
   * 切换商品选中状态
   */
  toggleSelect(e) {
    const { id } = e.currentTarget.dataset
    const { cartItems, selectedItems } = this.data

    const itemIndex = cartItems.findIndex(item => item.id === id)
    if (itemIndex === -1) return

    const isSelected = !cartItems[itemIndex].selected
    const newCartItems = [...cartItems]
    newCartItems[itemIndex].selected = isSelected

    const newSelectedItems = isSelected
      ? [...selectedItems, id]
      : selectedItems.filter(itemId => itemId !== id)

    this.setData({
      cartItems: newCartItems,
      selectedItems: newSelectedItems,
      selectAll: newSelectedItems.length === cartItems.length
    })

    this._updateTotal()
  },

  /**
   * 全选/取消全选
   */
  toggleSelectAll() {
    const { cartItems, selectAll } = this.data
    const newSelectAll = !selectAll

    const newCartItems = cartItems.map(item => ({
      ...item,
      selected: newSelectAll
    }))

    this.setData({
      cartItems: newCartItems,
      selectAll: newSelectAll,
      selectedItems: newSelectAll ? cartItems.map(item => item.id) : []
    })

    this._updateTotal()
  },

  /**
   * 更新总金额
   */
  _updateTotal() {
    const { cartItems, selectedItems } = this.data

    // 计算选中商品的总金额
    let total = 0
    let hasNumericPrice = false

    cartItems.forEach(item => {
      if (selectedItems.includes(item.id) && item.priceValue) {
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

    this.setData({
      cartTotal: hasNumericPrice ? `¥ ${total.toLocaleString()}` : '待确认'
    })
  },

  /**
   * 增加数量
   */
  increaseQuantity(e) {
    const { id } = e.currentTarget.dataset
    const { cartItems } = this.data

    const item = cartItems.find(item => item.id === id)
    if (!item) return

    const newQuantity = item.quantity + 1
    cartManager.updateQuantity(id, newQuantity)

    this._loadCartData()
  },

  /**
   * 减少数量
   */
  decreaseQuantity(e) {
    const { id } = e.currentTarget.dataset
    const { cartItems } = this.data

    const item = cartItems.find(item => item.id === id)
    if (!item) return

    if (item.quantity <= 1) {
      this._confirmRemove(id)
      return
    }

    const newQuantity = item.quantity - 1
    cartManager.updateQuantity(id, newQuantity)

    this._loadCartData()
  },

  /**
   * 确认删除商品
   */
  _confirmRemove(id) {
    wx.showModal({
      title: '移除商品',
      content: '确定要将该商品从购物车移除吗？',
      confirmColor: '#b85c38',
      success: (res) => {
        if (res.confirm) {
          this._removeItem(id)
        }
      }
    })
  },

  /**
   * 移除商品
   */
  _removeItem(id) {
    cartManager.removeFromCart(id)

    wx.showToast({
      title: '已移除',
      icon: 'success',
      duration: 1000
    })

    this._loadCartData()
  },

  /**
   * 滑动删除
   */
  deleteItem(e) {
    const { id } = e.currentTarget.dataset
    this._confirmRemove(id)
  },

  /**
   * 切换编辑模式
   */
  toggleEdit() {
    this.setData({
      isEditing: !this.data.isEditing
    })
  },

  /**
   * 删除选中商品
   */
  deleteSelected() {
    const { selectedItems } = this.data

    if (selectedItems.length === 0) {
      wx.showToast({
        title: '请选择要删除的商品',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '批量删除',
      content: `确定要删除选中的 ${selectedItems.length} 件商品吗？`,
      confirmColor: '#b85c38',
      success: (res) => {
        if (res.confirm) {
          selectedItems.forEach(id => {
            cartManager.removeFromCart(id)
          })

          wx.showToast({
            title: '已删除',
            icon: 'success',
            duration: 1000
          })

          this.setData({
            isEditing: false
          })

          this._loadCartData()
        }
      }
    })
  },

  /**
   * 清空购物车
   */
  clearCart() {
    wx.showModal({
      title: '清空购物车',
      content: '确定要清空购物车吗？此操作不可恢复。',
      confirmColor: '#b85c38',
      success: (res) => {
        if (res.confirm) {
          cartManager.clearCart()

          wx.showToast({
            title: '购物车已清空',
            icon: 'success',
            duration: 1000
          })

          this.setData({
            isEditing: false
          })

          this._loadCartData()
        }
      }
    })
  },

  /**
   * 去结算
   */
  async checkout() {
    const { selectedItems, cartItems } = this.data
    if (selectedItems.length === 0) {
      wx.showToast({
        title: '请选择要结算的商品',
        icon: 'none'
      })
      return
    }
    // 获取选中的商品
    const selectedGoods = cartItems.filter(item => selectedItems.includes(item.id))
    // 确认结算弹窗
    const confirmed = await new Promise((resolve) => {
      wx.showModal({
        title: '结算确认',
        content: `您选择了 ${selectedGoods.length} 件商品，总计 ${this.data.cartTotal}`,
        showCancel: true,
        confirmText: '确认结算',
        confirmColor: '#b85c38',
        success: (res) => resolve(res.confirm),
        fail: () => resolve(false)
      })
    })

    if (!confirmed) return

    // 显示加载
    wx.showLoading({ title: '正在创建订单...', mask: true })

    try {
      // 构建订单商品数据
      const orderItems = selectedGoods.map(item => ({
        id: item.id,
        quantity: item.quantity || 1
      }))

      // 调用订单云函数
      const result = await wx.cloud.callFunction({
        name: config.api.orders.create,
        data: {
          action: 'create',
          data: { items: orderItems }
        }
      })

      const orderResult = result.result

      if (!orderResult || !orderResult.success) {
        throw new Error(orderResult?.error || '订单创建失败')
      }

      wx.hideLoading()

      // 清除已结算的购物车商品
      const cartItemIds = orderResult.data.cartItemIds || selectedItems
      cartItemIds.forEach(id => {
        cartManager.removeFromCart(id)
      })

      // 显示成功并跳转
      wx.showToast({
        title: '订单创建成功',
        icon: 'success',
        duration: 1500
      })

      // 刷新购物车
      this._loadCartData()

      // 延迟跳转到订单详情（预留，等订单详情页实现后启用）
      // setTimeout(() => {
      //   wx.navigateTo({
      //     url: `/pages/order-detail/index?id=${orderResult.data.orderId}`
      //   })
      // }, 1500)

    } catch (error) {
      wx.hideLoading()
      logger.error('订单创建失败:', error)
      wx.showToast({
        title: error.message || '订单创建失败，请重试',
        icon: 'none',
        duration: 2000
      })
    }
  },

  /**
   * 继续购物
   */
  continueShopping() {
    wx.navigateBack()
  },

  /**
   * 点击商品跳转详情
   */
  goToDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/packages/models/model-generic-display/index?id=${id}`
    })
  }
})
