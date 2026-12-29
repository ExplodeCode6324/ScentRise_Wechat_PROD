const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    keyword: '',
    swiperList: [],
    categoryList: [],
    seriesTags: [],
    appTags: [],
    loading: true
  },

  onLoad() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const [collections, categories, tags] = await Promise.all([
        api.getCollections({ carousel: 1 }),
        api.getCategories(),
        api.getTags()
      ]);

      const swiperList = (collections || [])
        .filter(c => c.isCarousel)
        .sort((a, b) => (a.carouselSort || 0) - (b.carouselSort || 0));

      const allTags = tags || [];
      this.setData({
        swiperList,
        categoryList: categories || [],
        seriesTags: allTags.filter(t => t.category === '产品系列'),
        appTags: allTags.filter(t => t.category !== '产品系列'),
        loading: false
      });
    } catch (e) {
      console.error('首页加载失败:', e);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败，请下拉重试', icon: 'none' });
    }
  },

  onPullDownRefresh() {
    this.loadData().then(() => wx.stopPullDownRefresh());
  },

  onSearch(e) {
    const keyword = e.detail;
    app.globalData.searchKeyword = keyword;
    app.globalData.filterCategoryId = null;
    app.globalData.filterCategoryName = '';
    wx.switchTab({ url: '/pages/products/products' });
  },

  onSwiperTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/collection/collection?id=${id}` });
  },

  onCategoryTap(e) {
    const { id, name } = e.currentTarget.dataset;
    app.globalData.filterCategoryId = id;
    app.globalData.filterCategoryName = name;
    app.globalData.searchKeyword = '';
    wx.switchTab({ url: '/pages/products/products' });
  },

  onTagTap(e) {
    const { id, name } = e.currentTarget.dataset;
    if (id) {
      app.globalData.filterTagId = id;
      app.globalData.filterTagName = name || '';
      app.globalData.searchKeyword = '';
      app.globalData.filterCategoryId = null;
      app.globalData.filterCategoryName = '';
      wx.switchTab({ url: '/pages/products/products' });
    }
  }
});
