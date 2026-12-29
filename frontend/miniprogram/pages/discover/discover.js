const api = require('../../utils/api');

Page({
  data: {
    articles: [],
    page: 1,
    hasMore: true,
    loading: false
  },

  onLoad() {
    this.loadArticles();
  },

  async loadArticles() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });

    try {
      const res = await api.getArticles({
        page: this.data.page,
        page_size: 20
      });

      const list = (res && res.list) ? res.list : [];
      const articles = this.data.page === 1
        ? list
        : [...this.data.articles, ...list];

      // 格式化日期
      const formatted = articles.map(a => ({
        ...a,
        publishedAt: a.publishedAt ? a.publishedAt.slice(0, 10) : ''
      }));

      this.setData({
        articles: formatted,
        page: this.data.page + 1,
        hasMore: list.length >= 20,
        loading: false
      });
    } catch (e) {
      console.error('加载文章失败:', e);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  onLoadMore() {
    this.loadArticles();
  },

  onArticleTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/article-detail/article-detail?id=${id}` });
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true, articles: [] });
    this.loadArticles().then(() => wx.stopPullDownRefresh());
  }
});
