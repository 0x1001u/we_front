// app.js
const config = require('./config.js')

App({
  onLaunch: async function () {
    // 开发者工具版本兼容性处理
    console.log('[版本检测] 开始检查开发者工具版本');
    const appBaseInfo = wx.getAppBaseInfo();
    const sdkVersion = appBaseInfo.SDKVersion;
    console.log(`[版本检测] 当前基础库版本: ${sdkVersion}`);
    
    // 版本比较函数 (v1 >= v2 返回 true)
    const compareVersion = (v1, v2) => {
        v1 = v1.split('.').map(Number);
        v2 = v2.split('.').map(Number);
        for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
            const num1 = v1[i] || 0;
            const num2 = v2[i] || 0;
            if (num1 > num2) return true;
            if (num1 < num2) return false;
        }
        return true;
    };

    // 设置最低支持版本 (示例版本号)
    const MIN_SWITCH_TAB_VERSION = '2.0.0';
    const isSupported = compareVersion(sdkVersion, MIN_SWITCH_TAB_VERSION);
    console.log(`[版本检测] 是否支持 wx.switchTab: ${isSupported ? '是' : '否'}`);

    // 根据版本重定向方法
    this.globalData.safeNavigateToTab = (options) => {
        console.log(`[跳转] 准备跳转到页面: ${options.url}`);
        console.log(`[跳转] 当前基础库版本: ${sdkVersion}`);
        console.log(`[跳转] 是否支持 wx.switchTab: ${isSupported}`);
        console.log(`[跳转] 跳转选项:`, JSON.stringify(options));
        
        if (isSupported) {
            console.log(`[跳转] 使用 wx.switchTab 跳转到 ${options.url}`);
            wx.switchTab({
                ...options,
                success: (res) => {
                    console.log(`[跳转] wx.switchTab 跳转成功:`, res);
                    if (options.success) options.success(res);
                },
                fail: (err) => {
                    console.error(`[跳转] wx.switchTab 跳转失败:`, err);
                    console.log(`[跳转] 尝试使用 wx.reLaunch 替代跳转到 ${options.url}`);
                    wx.reLaunch({
                        ...options,
                        success: (res) => {
                            console.log(`[跳转] wx.reLaunch 跳转成功:`, res);
                            if (options.success) options.success(res);
                        },
                        fail: (err) => {
                            console.error(`[跳转] wx.reLaunch 跳转也失败:`, err);
                            if (options.fail) options.fail(err);
                        }
                    });
                },
                complete: () => {
                    console.log(`[跳转] wx.switchTab 跳转操作完成`);
                    if (options.complete) options.complete();
                }
            });
        } else {
            console.warn(`[跳转] 版本过低，使用 wx.reLaunch 替代跳转到 ${options.url}`);
            wx.reLaunch({
                ...options,
                success: (res) => {
                    console.log(`[跳转] wx.reLaunch 跳转成功:`, res);
                    if (options.success) options.success(res);
                },
                fail: (err) => {
                    console.error(`[跳转] wx.reLaunch 跳转失败:`, err);
                    if (options.fail) options.fail(err);
                },
                complete: () => {
                    console.log(`[跳转] wx.reLaunch 跳转操作完成`);
                    if (options.complete) options.complete();
                }
            });
        }
    };
    // 初始化云环境
    if (!config.useLocal) {
      wx.cloud.init({
        traceUser: true
      })
    }
    
    // 检查登录状态
    this.checkLoginStatus()
    
    // 初始化token
    await this.initToken()
    
    // 设置全局状态监听
    this.setupGlobalStateListener()
  },

  /**
   * 封装的微信云托管调用方法
   * @param {Object} obj 业务请求信息
   * @param {number} number 请求等待，默认不用传，用于初始化等待
   */
  async callContainer(obj, number = 0) {
    const that = this
    
    // 本地开发模式直接调用本地API
    if (that.globalData.useLocal) {
      return new Promise((resolve, reject) => {
        console.log(`[app] ===== 本地API请求分析 =====`)
        console.log(`[app] 请求URL: ${that.globalData.localBaseUrl}${obj.path}`)
        console.log(`[app] 请求方法: ${obj.method || 'GET'}`)
        console.log(`[app] 请求数据:`, obj.data || {})
        console.log(`[app] ===== 本地API请求分析结束 =====`)
        
        wx.request({
          url: `${that.globalData.localBaseUrl}${obj.path}`,
          method: obj.method || 'GET',
          data: obj.data || {},
          header: {
            'Content-Type': 'application/json',
            ...obj.header
          },
          success: (res) => {
            console.log(`[app] ===== 本地API响应分析 =====`)
            console.log(`[app] 响应状态码: ${res.statusCode}`)
            console.log(`[app] 响应数据:`, res.data)
            console.log(`[app] 响应数据类型:`, typeof res.data)
            console.log(`[app] ===== 本地API响应分析结束 =====`)
            
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(res.data)
            } else {
              reject(new Error(`请求失败: ${res.statusCode}`))
            }
          },
          fail: (err) => {
            console.error(`[app] ===== 本地API请求失败分析 =====`)
            console.error(`[app] 请求URL: ${that.globalData.localBaseUrl}${obj.path}`)
            console.error(`[app] 错误信息:`, err)
            console.error(`[app] ===== 本地API请求失败分析结束 =====`)
            reject(err)
          }
        })
      })
    }
    
    // 云环境调用
    if (that.cloud == null) {
      const cloud = new wx.cloud.Cloud({
        resourceEnv: that.globalData.envId
      })
      that.cloud = cloud
      await that.cloud.init()
    }
    
    try {
      const result = await that.cloud.callContainer({
        path: obj.path,
        method: obj.method || 'GET',
        data: obj.data || {},
        header: {
          'X-WX-SERVICE': that.globalData.serviceName,
          'Content-Type': 'application/json',
          ...obj.header
        }
      })
      
      console.log(`[app] ===== 云托管调用响应分析 =====`)
      console.log(`[app] 请求路径: ${obj.path}`)
      console.log(`[app] 请求方法: ${obj.method || 'GET'}`)
      console.log(`[app] 微信云托管调用结果${result.errMsg} | callid:${result.callID}`)
      console.log(`[app] 完整响应对象:`, result)
      console.log(`[app] result.data:`, result.data)
      console.log(`[app] result.data 类型:`, typeof result.data)
      console.log(`[app] ===== 云托管调用响应分析结束 =====`)
      
      return result.data
    } catch (e) {
      const error = e.toString()
      console.error(`[app] ===== 云托管调用错误分析 =====`)
      console.error(`[app] 请求路径: ${obj.path}`)
      console.error(`[app] 请求方法: ${obj.method || 'GET'}`)
      console.error(`[app] 错误信息: ${error}`)
      console.error(`[app] 错误对象:`, e)
      console.error(`[app] ===== 云托管调用错误分析结束 =====`)
      
      // 如果错误信息为未初始化，则等待300ms再次尝试，因为init过程是异步的
      if (error.indexOf("Cloud API isn't enabled") !== -1 && number < 3) {
        console.log(`[app] 云API未启用，等待重试... (尝试 ${number + 1}/3)`)
        return new Promise((resolve) => {
          setTimeout(function () {
            resolve(that.callContainer(obj, number + 1))
          }, 300)
        })
      } else {
        throw new Error(`微信云托管调用失败${error}`)
      }
    }
  },

  // 检查登录状态
  async checkLoginStatus() {
    try {
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo) {
        this.globalData.userInfo = userInfo
        this.globalData.isLoggedIn = true
      }
    } catch (error) {
      console.error('检查登录状态失败:', error)
    }
  },

  // 保存用户信息（包含token和refreshToken）
  saveUserInfo(data) {
    console.log('[app] ===== 开始保存用户信息 =====');
    console.log('[app] 接收到的完整数据:', JSON.stringify(data));
    console.log('[app] 接收到的数据类型:', typeof data);
    
    if (data && typeof data === 'object') {
      console.log('[app] 数据对象键:', Object.keys(data));
      console.log('[app] 数据中是否有user字段:', 'user' in data);
      
      // 检查是否有嵌套的user对象
      if (data.user && typeof data.user === 'object') {
        console.log('[app] 检测到嵌套的user对象');
        console.log('[app] user对象内容:', JSON.stringify(data.user));
        console.log('[app] user对象键:', Object.keys(data.user));
        console.log('[app] user.nickname:', data.user.nickname);
      }
    }
    
    // 提取token、refreshToken和用户信息
    const { token, refreshToken, ...userInfo } = data;
    
    console.log('[app] 提取的用户信息:', JSON.stringify(userInfo));
    console.log('[app] 提取的token:', token ? (typeof token === 'string' ? token.substring(0, 6) + '...' : JSON.stringify(token)) : '无token');
    console.log('[app] 提取的refreshToken:', refreshToken ? (typeof refreshToken === 'string' ? refreshToken.substring(0, 6) + '...' : JSON.stringify(refreshToken)) : '无refreshToken');
    
    // 检查提取的用户信息结构
    if (userInfo && typeof userInfo === 'object') {
      console.log('[app] 提取的用户信息对象键:', Object.keys(userInfo));
      console.log('[app] 提取的用户信息中是否有user字段:', 'user' in userInfo);
      
      // 如果提取的用户信息中还有嵌套的user对象，需要进一步处理
      let finalUserInfo = userInfo;
      if (userInfo.user && typeof userInfo.user === 'object') {
        console.log('[app] 检测到提取的用户信息中仍有嵌套的user对象');
        console.log('[app] 嵌套的user对象内容:', JSON.stringify(userInfo.user));
        finalUserInfo = {
          ...userInfo,
          ...userInfo.user // 将嵌套的user对象的属性展开到外层
        };
        // 移除嵌套的user对象，避免重复
        delete finalUserInfo.user;
        console.log('[app] 展开后的最终用户信息:', JSON.stringify(finalUserInfo));
      }
      
      // 确保必要的用户信息字段存在
      if (!finalUserInfo.nickname && finalUserInfo.nickName) {
        console.log('[app] 将nickName转换为nickname');
        finalUserInfo.nickname = finalUserInfo.nickName;
      }
      
      if (!finalUserInfo.avatar && finalUserInfo.avatarUrl) {
        console.log('[app] 将avatarUrl转换为avatar');
        finalUserInfo.avatar = finalUserInfo.avatarUrl;
      }
      
      // 保存用户信息
      this.globalData.userInfo = finalUserInfo;
      this.globalData.isLoggedIn = true;
      wx.setStorageSync('userInfo', finalUserInfo);
      
      console.log('[app] 用户信息已保存到globalData和storage');
      console.log('[app] 登录状态已设置为true');
      console.log('[app] 保存的用户信息结构验证:', JSON.stringify(this.globalData.userInfo));
    } else {
      console.warn('[app] 提取的用户信息为空或不是对象');
      this.globalData.userInfo = userInfo;
      this.globalData.isLoggedIn = true;
      wx.setStorageSync('userInfo', userInfo);
    }
    
    // 保存token
    if (token) {
      wx.setStorageSync('token', token);
      console.log('[app] Token已存储:', typeof token === 'string' ? token.substring(0, 6) + '...' : JSON.stringify(token));
      console.log('[app] Token存储验证:', wx.getStorageSync('token') ? '成功' : '失败');
    } else {
      console.warn('[app] 未收到token');
    }
    
    // 保存refreshToken
    if (refreshToken) {
      wx.setStorageSync('refreshToken', refreshToken);
      console.log('[app] RefreshToken已存储:', typeof refreshToken === 'string' ? refreshToken.substring(0, 6) + '...' : JSON.stringify(refreshToken));
      console.log('[app] RefreshToken存储验证:', wx.getStorageSync('refreshToken') ? '成功' : '失败');
    } else {
      console.warn('[app] 未收到refreshToken');
    }
    
    // 触发登录状态变化事件
    this.emitEvent('loginStateChanged', true);
    console.log('[app] 已触发loginStateChanged事件');
    console.log('[app] ===== 用户信息保存完成 =====');
  },

  // 检查token有效性
  async checkTokenValid() {
    const token = wx.getStorageSync('token')
    if (!token) {
      console.log('[app] checkTokenValid: token不存在')
      return false
    }
    
    try {
      console.log('[app] 验证token有效性...')
      console.log('[app] 当前token:', typeof token === 'string' ? token.substring(0, 6) + '...' : JSON.stringify(token))
      console.log('[app] 请求路径: /api/v1/users/me')
      console.log('[app] 请求方法: GET')
      console.log('[app] Authorization header:', `Bearer ${typeof token === 'string' ? token.substring(0, 6) + '...' : JSON.stringify(token)}`)
      
      const result = await this.callContainer({
        path: '/api/v1/users/me',
        method: 'GET',
        header: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      console.log('[app] Token验证响应结果:', result)
      console.log('[app] Token验证结果:', result.code === 0 ? '有效' : '无效')
      console.log('[app] Token验证响应完整数据:', JSON.stringify(result))
      
      // 如果响应码为0表示token有效，其他情况表示token无效
      return result.code === 0
    } catch (error) {
      console.error('[app] Token验证错误:', error)
      console.error('[app] Token验证错误详情:', JSON.stringify(error))
      
      // 如果是401或403错误，表示token无效
      if (error.message && (error.message.includes('401') || error.message.includes('403'))) {
        console.log('[app] Token验证失败: 未授权或禁止访问')
        return false
      }
      
      return false
    }
  },
  
  // 刷新token
  async refreshToken() {
    const refreshToken = wx.getStorageSync('refreshToken')
    if (!refreshToken) {
      console.warn('[app] 刷新token失败: refreshToken不存在')
      return null
    }
    
    console.log('[app] 尝试刷新token...')
    console.log('[app] 当前refreshToken:', typeof refreshToken === 'string' ? refreshToken.substring(0, 6) + '...' : JSON.stringify(refreshToken))
    
    try {
      // 注意：后端目前没有实现refresh-token接口
      // 这里暂时返回null，表示无法刷新token，需要重新登录
      console.warn('[app] 后端未实现refresh-token接口，无法刷新token')
      return null
    } catch (error) {
      console.error('[app] 刷新token错误:', error)
      return null
    }
  },

  // 初始化token
  async initToken() {
    console.log('[app] initToken started')
    
    // 1. 获取token
    const token = wx.getStorageSync('token')
    if (!token) {
      console.log('[app] initToken: token不存在')
      return
    }
    
    // 2. 验证token有效性
    let isValidToken = false
    try {
      isValidToken = await this.checkTokenValid()
      console.log(`[app] initToken: token验证${isValidToken ? '有效' : '无效'}`)
    } catch (error) {
      console.error('[app] initToken: token验证异常', error)
    }
    
    // 3. 如果token无效，尝试刷新
    if (!isValidToken) {
      console.log('[app] initToken: token无效，尝试刷新')
      const newToken = await this.refreshToken()
      if (!newToken) {
        console.warn('[app] initToken: token刷新失败，清除用户信息')
        this.clearUserInfo()
      }
    }
  },
  
  // 设置全局状态监听
  setupGlobalStateListener() {
    const that = this
    // 监听登录状态变化
    Object.defineProperty(this.globalData, 'isLoggedIn', {
      set: function(value) {
        this._isLoggedIn = value
        // 触发全局事件
        that.emitEvent('loginStateChanged', value)
      },
      get: function() {
        return this._isLoggedIn
      }
    })
    
    // 监听用户信息变化
    Object.defineProperty(this.globalData, 'userInfo', {
      set: function(value) {
        this._userInfo = value
        // 触发全局事件
        that.emitEvent('userInfoChanged', value)
      },
      get: function() {
        return this._userInfo
      }
    })
  },
  
  // 事件监听器存储
  _eventListeners: {},
  
  // 监听事件
  onEvent(eventName, callback) {
    if (!this._eventListeners[eventName]) {
      this._eventListeners[eventName] = []
    }
    this._eventListeners[eventName].push(callback)
  },
  
  // 移除事件监听
  offEvent(eventName, callback) {
    if (this._eventListeners[eventName]) {
      const index = this._eventListeners[eventName].indexOf(callback)
      if (index !== -1) {
        this._eventListeners[eventName].splice(index, 1)
      }
    }
  },
  
  // 触发事件
  emitEvent(eventName, data) {
    if (this._eventListeners[eventName]) {
      this._eventListeners[eventName].forEach(callback => {
        callback(data)
      })
    }
  },

  // 清除用户信息
  clearUserInfo() {
    this.globalData.userInfo = null
    this.globalData.isLoggedIn = false
    wx.removeStorageSync('userInfo')
    wx.removeStorageSync('token')
    wx.removeStorageSync('refreshToken') // 新增：清除refreshToken
    console.log('[app] 已清除所有用户信息和token')
    
    // 触发事件
    this.emitEvent('loginStateChanged', false)
    this.emitEvent('userInfoChanged', null)
  },

  // 显示加载提示
  showLoading(title = '加载中...') {
    wx.showLoading({
      title: title,
      mask: true
    })
  },

  // 隐藏加载提示
  hideLoading() {
    wx.hideLoading()
  },

  // 显示错误提示
  showError(message) {
    wx.showToast({
      title: message,
      icon: 'none',
      duration: 3000
    })
  },

  // 显示成功提示
  showSuccess(message) {
    wx.showToast({
      title: message,
      icon: 'success',
      duration: 2000
    })
  },

  globalData: {
    _userInfo: null,
    _isLoggedIn: false,
    envId: config.envId,
    serviceName: config.serviceName,
    apiBase: config.apiBase,
    useLocal: config.useLocal,
    localBaseUrl: config.localBaseUrl,
    
    // 通过getter/setter访问
    get userInfo() {
      return this._userInfo
    },
    set userInfo(value) {
      this._userInfo = value
    },
    get isLoggedIn() {
      return this._isLoggedIn
    },
    set isLoggedIn(value) {
      this._isLoggedIn = value
    }
  }
})