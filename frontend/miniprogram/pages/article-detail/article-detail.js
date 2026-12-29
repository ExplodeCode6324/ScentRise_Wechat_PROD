const api = require('../../utils/api');

Page({
  data: {
    article: {}
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      wx.showToast({ title: '文章ID缺失', icon: 'none' });
      return;
    }
    this.loadArticle(id);
  },

  async loadArticle(id) {
    wx.showLoading({ title: '加载中' });
    try {
      const article = await api.getArticle(id);
      if (!article || !article.title) {
        wx.showToast({ title: '文章不存在', icon: 'none' });
        wx.hideLoading();
        return;
      }

      article.publishedAt = article.publishedAt
        ? article.publishedAt.slice(0, 10)
        : '';

      this.setData({ article });
      wx.hideLoading();

      if (article.title) {
        wx.setNavigationBarTitle({ title: article.title });
      }
    } catch (e) {
      wx.hideLoading();
      console.error('加载文章失败:', e);
      wx.showToast({ title: '加载失败，请返回重试', icon: 'none' });
    }
  },

  onShareAppMessage() {
    return {
      title: this.data.article.title || 'ScentRise 文章',
      path: `/pages/article-detail/article-detail?id=${this.data.article.id}`,
      imageUrl: this.data.article.coverImage || ''
    };
  }
});
