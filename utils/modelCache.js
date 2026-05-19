/**
 * 模型文件缓存管理器
 * 通过预下载模型到本地临时文件加速加载
 */

const logger = require('./logger').createPageLogger('ModelCache');

const CACHE_KEY = '__model_cache__';
const CACHE_TTL = 30 * 60 * 1000; // 30分钟

let memoryCache = {};

function _getStorageCache() {
  try {
    return wx.getStorageSync(CACHE_KEY) || {};
  } catch (e) {
    return {};
  }
}

function _saveStorageCache(cache) {
  try {
    wx.setStorageSync(CACHE_KEY, cache);
  } catch (e) {
    // ignore
  }
}

function _isCacheValid(entry) {
  return entry && entry.localPath && (Date.now() - entry.timestamp < CACHE_TTL);
}

/**
 * 获取模型本地路径（优先缓存）
 * @param {string} url 远程模型URL（HTTPS）
 * @param {Function} onProgress 下载进度回调 (progress: number) => void
 * @returns {Promise<string>} 本地文件路径或原始URL
 */
async function getLocalModelPath(url, onProgress) {
  if (!url || !/^https?:\/\//i.test(url)) {
    return url;
  }

  // 1. 检查内存缓存
  const memEntry = memoryCache[url];
  if (_isCacheValid(memEntry)) {
    try {
      const stat = wx.getFileSystemManager().statSync(memEntry.localPath);
      if (stat) {
        logger.debug('模型内存缓存命中:', url);
        return memEntry.localPath;
      }
    } catch (e) {
      delete memoryCache[url];
    }
  }

  // 2. 检查存储缓存
  const storageCache = _getStorageCache();
  const storageEntry = storageCache[url];
  if (_isCacheValid(storageEntry)) {
    try {
      const stat = wx.getFileSystemManager().statSync(storageEntry.localPath);
      if (stat) {
        memoryCache[url] = storageEntry;
        logger.debug('模型存储缓存命中:', url);
        return storageEntry.localPath;
      }
    } catch (e) {
      delete storageCache[url];
      _saveStorageCache(storageCache);
    }
  }

  // 3. 下载到本地
  try {
    const localPath = await _downloadModel(url, onProgress);
    if (localPath) {
      const entry = { localPath, timestamp: Date.now() };
      memoryCache[url] = entry;
      storageCache[url] = entry;
      _saveStorageCache(storageCache);
      logger.debug('模型已下载到本地:', localPath);
      return localPath;
    }
  } catch (e) {
    logger.warn('模型下载失败，使用远程URL:', e);
  }

  return url;
}

function _downloadModel(url, onProgress) {
  return new Promise((resolve) => {
    const task = wx.downloadFile({
      url: url,
      timeout: 30000,
      success: (res) => {
        if (res.statusCode === 200 && res.tempFilePath) {
          const fs = wx.getFileSystemManager();
          const fileName = 'model_' + _hashUrl(url) + '.glb';
          const savedPath = `${wx.env.USER_DATA_PATH}/${fileName}`;
          try {
            try { fs.unlinkSync(savedPath); } catch (e) { /* ignore */ }
            fs.saveFileSync(res.tempFilePath, savedPath);
            resolve(savedPath);
          } catch (e) {
            logger.warn('保存模型文件失败，使用临时路径:', e);
            resolve(res.tempFilePath);
          }
        } else {
          resolve(null);
        }
      },
      fail: (e) => {
        logger.warn('下载模型文件失败:', e);
        resolve(null);
      }
    });

    if (onProgress && typeof onProgress === 'function') {
      task.onProgressUpdate((res) => {
        onProgress(res.progress || 0);
      });
    }
  });
}

function _hashUrl(url) {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = ((hash << 5) - hash) + url.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

/**
 * 预加载模型（后台下载，不阻塞）
 * @param {string} url 远程模型URL
 */
function preloadModel(url) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  // 检查是否已缓存
  if (_isCacheValid(memoryCache[url])) return;
  const storageCache = _getStorageCache();
  if (_isCacheValid(storageCache[url])) {
    memoryCache[url] = storageCache[url];
    return;
  }

  // 后台下载
  getLocalModelPath(url).catch(() => {});
}

/**
 * 清理缓存
 */
function clearCache() {
  memoryCache = {};
  try {
    wx.removeStorageSync(CACHE_KEY);
  } catch (e) { /* ignore */ }
}

/**
 * 同步检查缓存（不触发下载），用于快速判断是否已有本地文件
 * @param {string} url 远程模型URL
 * @returns {string|null} 本地文件路径或null
 */
function getCachedLocalModelPath(url) {
  if (!url || !/^https?:\/\//i.test(url)) return null;

  // 检查内存缓存
  const memEntry = memoryCache[url];
  if (_isCacheValid(memEntry)) {
    try {
      wx.getFileSystemManager().statSync(memEntry.localPath);
      return memEntry.localPath;
    } catch (e) {
      delete memoryCache[url];
    }
  }

  // 检查存储缓存
  const storageCache = _getStorageCache();
  const storageEntry = storageCache[url];
  if (_isCacheValid(storageEntry)) {
    try {
      wx.getFileSystemManager().statSync(storageEntry.localPath);
      memoryCache[url] = storageEntry;
      return storageEntry.localPath;
    } catch (e) {
      delete storageCache[url];
      _saveStorageCache(storageCache);
    }
  }

  return null;
}

module.exports = {
  getLocalModelPath,
  getCachedLocalModelPath,
  preloadModel,
  clearCache
};
