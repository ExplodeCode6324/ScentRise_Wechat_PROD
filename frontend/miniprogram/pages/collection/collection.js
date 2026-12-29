const api = require('../../utils/api');

Page({
  data: {
    collection: {}
  },

  onLoad(options) {
    const id = options.id;
    this.loadCollection(id);
  },

  async loadCollection(id) {
    try {
      const collections = await api.getCollections();
      const collection = (collections || []).find(c => c.id == id) || {};
      this.setData({ collection });

      if (collection.name) {
        wx.setNavigationBarTitle({ title: collection.name });
      }
    } catch (e) {
      console.error('加载合集失败:', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  onProductTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${id}` });
  }
});
