// 购物车页面逻辑
const cartManager = require('../../utils/cartManager')
const logger = require('../../utils/logger').createPageLogger('Cart')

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
  checkout() {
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

    // 跳转到订单确认页面（这里先显示提示）
    wx.showModal({
      title: '结算确认',
      content: `您选择了 ${selectedGoods.length} 件商品，总计 ${this.data.cartTotal}`,
      showCancel: true,
      confirmText: '确认结算',
      confirmColor: '#b85c38',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '订单创建成功',
            icon: 'success'
          })

          // 清除已结算的商品
          selectedItems.forEach(id => {
            cartManager.removeFromCart(id)
          })

          this._loadCartData()
        }
      }
    })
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
      url: `/pages/collection-detail/index?id=${id}`
    })
  }
})
