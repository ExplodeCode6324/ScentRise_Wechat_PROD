// CloudBase 环境 ID（app.js 中 wx.cloud.init 已初始化）
const ENV_ID = 'prod-d9g41e98p312d1f01';
const SERVICE_NAME = 'flask-kkuq';

function request(method, path, data = null) {
  const options = {
    config: { env: ENV_ID },
    path: path,
    method: method,
    header: { 'X-WX-SERVICE': SERVICE_NAME },
  };
  // GET 请求参数已拼入 path query string，不传 data
  if (method !== 'GET' && data !== null) {
    options.data = data;
  }
  return new Promise((resolve, reject) => {
    wx.cloud.callContainer({
      ...options,
      success: res => {
        if (res.data.code === 0) {
          resolve(res.data.data);
        } else {
          reject(res.data.errorMsg || '请求失败');
        }
      },
      fail: reject
    });
  });
}

// GET 参数拼接到 URL
function get(path, params = {}) {
  const query = Object.keys(params)
    .filter(k => params[k] !== null && params[k] !== undefined && params[k] !== '')
    .map(k => `${k}=${encodeURIComponent(params[k])}`)
    .join('&');
  const url = query ? `${path}?${query}` : path;
  return request('GET', url);
}

module.exports = {
  getProducts:    (p) => get('/api/products', p),
  getProduct:     (id) => get(`/api/products/${id}`),
  getCategories:  ()   => get('/api/categories'),
  getCollections: (p) => get('/api/collections', p),
  getArticles:    (p) => get('/api/articles', p),
  getArticle:     (id) => get(`/api/articles/${id}`),
  getCompany:     ()   => get('/api/company'),
  getTags:        (p) => get('/api/tags', p),
};
