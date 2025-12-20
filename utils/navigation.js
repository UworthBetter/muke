/**
 * 统一导航工具类
 * 封装页面跳转逻辑，提供统一的 loading 状态和错误处理
 */
const logger = require('./logger').createPageLogger('Navigation');

class Navigation {
  /**
   * 跳转到指定页面（非 tabBar 页面）
   * @param {string} url - 页面路径
   * @param {Object} options - 配置选项
   * @param {string} options.loadingText - loading 文字
   * @param {boolean} options.showSuccess - 是否显示成功提示
   * @param {string} options.successText - 成功提示文字
   */
  static navigateTo(url, options = {}) {
    const {
      loadingText = '加载中...',
      showSuccess = false,
      successText = '跳转成功'
    } = options;

    // 显示 loading
    wx.showLoading({
      title: loadingText,
      mask: true
    });

    return new Promise((resolve, reject) => {
      wx.navigateTo({
        url: url,
        success: (res) => {
          logger.debug(`navigateTo success: ${url}`, res);
          wx.hideLoading();
          
          if (showSuccess) {
            wx.showToast({
              title: successText,
              icon: 'success',
              duration: 1500
            });
          }
          
          resolve(res);
        },
        fail: (err) => {
          logger.error(`navigateTo failed: ${url}`, err);
          wx.hideLoading();
          
          wx.showModal({
            title: '跳转失败',
            content: `页面跳转失败: ${err.errMsg || '未知错误'}`,
            showCancel: false
          });
          
          reject(err);
        }
      });
    });
  }

  /**
   * 跳转到 tabBar 页面
   * @param {string} url - 页面路径
   * @param {Object} options - 配置选项
   */
  static switchTab(url, options = {}) {
    const { showSuccess = false, successText = '跳转成功' } = options;

    return new Promise((resolve, reject) => {
      wx.switchTab({
        url: url,
        success: (res) => {
          logger.debug(`switchTab success: ${url}`, res);
          
          if (showSuccess) {
            wx.showToast({
              title: successText,
              icon: 'success',
              duration: 1500
            });
          }
          
          resolve(res);
        },
        fail: (err) => {
          logger.error(`switchTab failed: ${url}`, err);
          
          wx.showModal({
            title: '跳转失败',
            content: `页面跳转失败: ${err.errMsg || '未知错误'}`,
            showCancel: false
          });
          
          reject(err);
        }
      });
    });
  }

  /**
   * 重定向到指定页面（关闭当前页面）
   * @param {string} url - 页面路径
   * @param {Object} options - 配置选项
   */
  static redirectTo(url, options = {}) {
    const { showSuccess = false, successText = '跳转成功' } = options;

    return new Promise((resolve, reject) => {
      wx.redirectTo({
        url: url,
        success: (res) => {
          logger.debug(`redirectTo success: ${url}`, res);
          
          if (showSuccess) {
            wx.showToast({
              title: successText,
              icon: 'success',
              duration: 1500
            });
          }
          
          resolve(res);
        },
        fail: (err) => {
          logger.error(`redirectTo failed: ${url}`, err);
          
          wx.showModal({
            title: '跳转失败',
            content: `页面跳转失败: ${err.errMsg || '未知错误'}`,
            showCancel: false
          });
          
          reject(err);
        }
      });
    });
  }

  /**
   * 返回上一页
   * @param {number} delta - 返回的页面数
   */
  static navigateBack(delta = 1) {
    return new Promise((resolve, reject) => {
      wx.navigateBack({
        delta: delta,
        success: (res) => {
          logger.debug(`navigateBack success: delta=${delta}`, res);
          resolve(res);
        },
        fail: (err) => {
          logger.error(`navigateBack failed: delta=${delta}`, err);
          reject(err);
        }
      });
    });
  }

  /**
   * 跳转到模型展示页面（通用方法）
   * @param {Object} params - 模型参数
   * @param {string} params.id - 模型ID
   * @param {string} params.title - 模型标题
   * @param {string} params.type - 模型类型
   * @param {string} params.modelPath - 模型路径
   * @param {string} params.description - 模型描述
   * @param {string} params.author - 作者
   * @param {string} params.price - 价格
   * @param {string} params.priceLabel - 价格标签
   */
  static navigateToModelDisplay(params) {
    const baseUrl = '/packages/models/model-generic-display/index';
    const queryParams = Object.keys(params)
      .filter(key => params[key] != null)
      .map(key => `${key}=${encodeURIComponent(params[key])}`)
      .join('&');
    
    const url = `${baseUrl}?${queryParams}`;
    
    return this.navigateTo(url, {
      loadingText: '加载模型中...',
      showSuccess: true,
      successText: '模型加载成功'
    });
  }
}

module.exports = Navigation;