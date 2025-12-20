/**
 * 搜索栏组件逻辑
 * 提供统一的搜索功能和搜索建议
 */

const logger = require('../../utils/logger').createPageLogger('SearchBar');

Component({
  properties: {
    // 占位符文本
    placeholder: {
      type: String,
      value: '搜索藏品...'
    },
    // 是否显示搜索建议
    showSuggestions: {
      type: Boolean,
      value: true
    },
    // 搜索建议数据
    suggestions: {
      type: Array,
      value: []
    },
    // 防抖延迟（毫秒）
    debounceDelay: {
      type: Number,
      value: 300
    }
  },

  data: {
    searchText: '',      // 搜索文本
    focused: false,      // 输入框是否聚焦
    timer: null         // 防抖定时器
  },

  methods: {
    /**
     * 输入框输入事件
     */
    onInput(e) {
      const value = e.detail.value;
      this.setData({ searchText: value });
      
      // 防抖处理
      this._debounceSearch(value);
      
      // 触发输入事件
      this.triggerEvent('input', { value });
    },

    /**
     * 防抖搜索
     */
    _debounceSearch(value) {
      // 清理之前的定时器
      if (this.data.timer) {
        clearTimeout(this.data.timer);
        this.data.timer = null;
      }
      
      // 设置新的定时器
      this.data.timer = setTimeout(() => {
        this.triggerEvent('searchChange', { value });
        this.data.timer = null; // 执行完成后清理引用
      }, this.properties.debounceDelay);
    },

    /**
     * 输入框聚焦事件
     */
    onFocus(e) {
      this.setData({ focused: true });
      this.triggerEvent('focus', { value: this.data.searchText });
      
      logger.debug('Search bar focused');
    },

    /**
     * 输入框失焦事件
     */
    onBlur(e) {
      // 延迟隐藏搜索建议，以便点击建议项
      const blurTimer = setTimeout(() => {
        this.setData({ focused: false });
      }, 200);
      
      // 存储定时器引用以便清理
      this.data.blurTimer = blurTimer;
      
      this.triggerEvent('blur', { value: this.data.searchText });
      
      logger.debug('Search bar blurred');
    },

    /**
     * 清除搜索文本
     */
    onClear(e) {
      this.setData({ searchText: '' });
      this.triggerEvent('clear');
      this.triggerEvent('searchChange', { value: '' });
      
      logger.debug('Search text cleared');
    },

    /**
     * 执行搜索
     */
    onSearch(e) {
      const value = this.data.searchText;
      
      if (value.trim() === '') {
        wx.showToast({
          title: '请输入搜索关键词',
          icon: 'none',
          duration: 1500
        });
        return;
      }
      
      this.triggerEvent('search', { value });
      
      logger.debug('Search executed', { keyword: value });
    },

    /**
     * 点击搜索建议
     */
    onSuggestionTap(e) {
      const suggestion = e.currentTarget.dataset.suggestion;
      this.setData({ searchText: suggestion });
      
      // 触发搜索事件
      this.triggerEvent('search', { value: suggestion });
      
      logger.debug('Suggestion tapped', { suggestion });
    },

    /**
     * 外部调用方法：设置搜索文本
     */
    setSearchText(text) {
      this.setData({ searchText: text });
    },

    /**
     * 外部调用方法：获取搜索文本
     */
    getSearchText() {
      return this.data.searchText;
    },

    /**
     * 外部调用方法：聚焦输入框
     */
    focus() {
      // 这里需要获取输入框实例并调用 focus 方法
      // 由于小程序限制，可能需要通过选择器获取
      // 暂时通过触发事件让父组件处理
      this.triggerEvent('requestFocus');
    },

    /**
     * 外部调用方法：清空搜索
     */
    clear() {
      this.onClear();
    }
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    detached() {
      // 清理所有定时器，防止内存泄漏
      if (this.data.timer) {
        clearTimeout(this.data.timer);
        this.data.timer = null;
      }
      if (this.data.blurTimer) {
        clearTimeout(this.data.blurTimer);
        this.data.blurTimer = null;
      }
    }
  }
});