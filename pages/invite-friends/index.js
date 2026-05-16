const logger = require('../../utils/logger').createPageLogger('InviteFriendsPage');

Page({
  data: {
    inviteLink: '',
    qrcodeUrl: ''
  },

  onLoad(options) {
    this._generateInviteLink();
    // 不再自动生成二维码，使用自定义图片
  },

  /**
   * 返回首页
   */
  goBack() {
    logger.debug('Navigating back to home page');
    wx.navigateBack({
      delta: 1,
      success: function(res) {
        logger.debug('Navigation back success', res);
      },
      fail: function(err) {
        logger.error('Navigation back failed:', err);
        // 如果返回失败，直接跳转到首页
        wx.switchTab({
          url: '/pages/index/index',
          fail: function() {
            wx.showToast({
              title: '返回失败',
              icon: 'error'
            });
          }
        });
      }
    });
  },

  onReady() {
    // 不再需要绘制二维码
  },

  /**
   * 生成邀请链接
   */
  _generateInviteLink() {
    const userId = wx.getStorageSync('userId') || wx.getStorageSync('visitorId') || `visitor_${Date.now()}`;
    const inviteLink = `/pages/index/index?inviteCode=${encodeURIComponent(userId)}`;
    
    this.setData({
      inviteLink: inviteLink
    });
    
    logger.debug('Generated invite link:', inviteLink);
  },

  /**
   * 生成二维码
   */
  _generateQRCode() {
    // 这里可以使用第三方二维码生成库
    // 暂时使用模拟数据
    this.setData({
      qrcodeUrl: this.data.inviteLink
    });
  },

  /**
   * 绘制二维码到Canvas - 改进版
   */
  _drawQRCode() {
    const ctx = wx.createCanvasContext('qrcodeCanvas');
    const canvasSize = 200;
    const qrCodeSize = 160;
    const padding = (canvasSize - qrCodeSize) / 2;

    // 清空画布
    ctx.clearRect(0, 0, canvasSize, canvasSize);
    
    // 绘制白色背景
    ctx.setFillStyle('#ffffff');
    ctx.fillRect(0, 0, canvasSize, canvasSize);
    
    // 绘制二维码边框
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.strokeRect(padding - 1, padding - 1, qrCodeSize + 2, qrCodeSize + 2);
    
    // 生成简单的二维码图案（模拟真实二维码结构）
    ctx.setFillStyle('#000000');
    
    // 二维码定位标记（三个角）
    this._drawQRCornerMarker(ctx, padding, padding, 20);
    this._drawQRCornerMarker(ctx, padding + qrCodeSize - 20, padding, 20);
    this._drawQRCornerMarker(ctx, padding, padding + qrCodeSize - 20, 20);
    
    // 绘制数据区域（模拟）
    const dataPoints = this._generateQRDataPattern(qrCodeSize);
    dataPoints.forEach(point => {
      const x = padding + point.x * (qrCodeSize / 21);
      const y = padding + point.y * (qrCodeSize / 21);
      const size = qrCodeSize / 21;
      ctx.fillRect(x, y, size, size);
    });
    
    ctx.draw();
    
    logger.debug('Improved QR code drawn on canvas');
  },

  /**
   * 绘制二维码角标记
   */
  _drawQRCornerMarker(ctx, x, y, size) {
    // 外框
    ctx.setFillStyle('#000000');
    ctx.fillRect(x, y, size, size);
    
    // 内框
    ctx.setFillStyle('#ffffff');
    ctx.fillRect(x + 4, y + 4, size - 8, size - 8);
    
    // 中心点
    ctx.setFillStyle('#000000');
    ctx.fillRect(x + 6, y + 6, size - 12, size - 12);
  },

  /**
   * 生成二维码数据点图案
   */
  _generateQRDataPattern(size) {
    const points = [];
    const gridSize = 21; // 简化版二维码网格大小
    
    // 生成随机数据点（模拟真实二维码）
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        // 跳过定位标记区域
        if ((i < 7 && j < 7) || 
            (i < 7 && j >= gridSize - 7) || 
            (i >= gridSize - 7 && j < 7)) {
          continue;
        }
        
        // 随机生成数据点（模拟二维码数据）
        if (Math.random() > 0.6) {
          points.push({ x: i, y: j });
        }
      }
    }
    
    return points;
  },

  /**
   * 复制链接
   */
  copyLink() {
    const that = this;
    wx.setClipboardData({
      data: this.data.inviteLink,
      success: function() {
        logger.debug('Link copied to clipboard');
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        });
      },
      fail: function(err) {
        logger.error('Failed to copy link:', err);
        wx.showToast({
          title: '复制失败',
          icon: 'error'
        });
      }
    });
  },

  /**
   * 分享给微信好友
   */
  shareToWechat() {
    if (wx.shareAppMessage) {
      wx.shareAppMessage({
        title: '邀请您加入数字艺术藏品世界',
        desc: '发现独特的数字艺术品，与好友一起探索艺术之旅',
        path: this.data.inviteLink,
        imageUrl: '/assets/share-poster.jpg',
        success: function(res) {
          logger.debug('Share to wechat success', res);
          wx.showToast({
            title: '分享成功',
            icon: 'success'
          });
        },
        fail: function(err) {
          logger.error('Share to wechat failed:', err);
          wx.showToast({
            title: '分享失败',
            icon: 'error'
          });
        }
      });
    } else {
      wx.showModal({
        title: '提示',
        content: '当前版本暂不支持分享功能',
        showCancel: false
      });
    }
  },

  /**
   * 分享到朋友圈
   */
  shareToTimeline() {
    if (wx.shareTimeline) {
      wx.shareTimeline({
        title: '数字艺术藏品 - 邀请好友',
        imageUrl: '/assets/share-poster.jpg',
        success: function(res) {
          logger.debug('Share to timeline success', res);
          wx.showToast({
            title: '分享成功',
            icon: 'success'
          });
        },
        fail: function(err) {
          logger.error('Share to timeline failed:', err);
          wx.showToast({
            title: '分享失败',
            icon: 'error'
          });
        }
      });
    } else {
      wx.showModal({
        title: '提示',
        content: '当前版本暂不支持朋友圈分享',
        showCancel: false
      });
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '邀请您加入数字艺术藏品世界',
      desc: '发现独特的数字艺术品，与好友一起探索艺术之旅',
      path: this.data.inviteLink,
      imageUrl: '/assets/share-poster.jpg'
    };
  },

  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '数字艺术藏品 - 邀请好友',
      imageUrl: '/assets/share-poster.jpg'
    };
  }
});
