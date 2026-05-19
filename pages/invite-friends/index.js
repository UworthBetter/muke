const logger = require('../../utils/logger').createPageLogger('InviteFriendsPage');
const QRCode = require('../../utils/qrcode');

Page({
  data: {
    inviteLink: '',
    inviteCode: '',
    qrcodeUrl: ''
  },

  onLoad(options) {
    this._generateInviteCode();
    this._generateInviteLink();
    this._drawQRCode();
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
    // QR code will be drawn when canvas is ready
  },

  /**
   * 生成邀请码
   */
  _generateInviteCode() {
    // 生成6位随机邀请码
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let inviteCode = '';
    for (let i = 0; i < 6; i++) {
      inviteCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    this.setData({ inviteCode });
    logger.debug('Generated invite code:', inviteCode);
  },

  /**
   * 生成邀请链接
   */
  _generateInviteLink() {
    const inviteCode = this.data.inviteCode;
    // 邀请链接格式：小程序页面路径 + 邀请码参数
    const inviteLink = `/pages/index/index?inviteCode=${inviteCode}`;
    
    this.setData({ inviteLink });
    logger.debug('Generated invite link:', inviteLink);
  },

  /**
   * 绘制二维码到Canvas
   */
  _drawQRCode() {
    const that = this;
    
    // 等待 canvas 组件准备好
    setTimeout(() => {
      const query = wx.createSelectorQuery();
      query.select('#qrcodeCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (res[0]) {
            const canvas = res[0].node;
            const ctx = canvas.getContext('2d');
            
            // 设置 canvas 尺寸
            const dpr = wx.getSystemInfoSync().pixelRatio;
            canvas.width = 200 * dpr;
            canvas.height = 200 * dpr;
            ctx.scale(dpr, dpr);
            
            // 生成二维码内容：小程序页面路径 + 邀请码
            const qrContent = that.data.inviteLink;
            
            // 使用 QRCode 库生成真实二维码
            QRCode.drawOnCanvas(ctx, 200, 200, qrContent, {
              margin: 2,
              color: {
                dark: '#000000',
                light: '#ffffff'
              }
            });
            
            logger.debug('Real QR code drawn on canvas');
          }
        });
    }, 300);
  },

  /**
   * 复制链接
   */
  copyLink() {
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
   * 保存二维码到相册
   */
  saveQRCode() {
    const query = wx.createSelectorQuery();
    query.select('#qrcodeCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (res[0]) {
          const canvas = res[0].node;
          
          wx.canvasToTempFilePath({
            canvas: canvas,
            success: function(res) {
              wx.saveImageToPhotosAlbum({
                filePath: res.tempFilePath,
                success: function() {
                  wx.showToast({
                    title: '二维码已保存',
                    icon: 'success'
                  });
                },
                fail: function(err) {
                  logger.error('Failed to save image:', err);
                  wx.showToast({
                    title: '保存失败',
                    icon: 'error'
                  });
                }
              });
            },
            fail: function(err) {
              logger.error('Failed to export canvas:', err);
            }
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
        query: `inviteCode=${this.data.inviteCode}`,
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
      query: `inviteCode=${this.data.inviteCode}`,
      imageUrl: '/assets/share-poster.jpg'
    };
  }
});
