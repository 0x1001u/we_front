// pages/login/login.js
const app = getApp()

Page({
  data: {
    loading: false
  },

  onLoad: function (options) {
    console.log('[login] 页面加载')
    
    // 监听登录状态变化
    app.onEvent('loginStateChanged', (isLoggedIn) => {
      console.log('[login] 监听到登录状态变化:', isLoggedIn)
      if (isLoggedIn) {
        console.log('[login] 登录状态变为已登录，准备跳转')
        // 可以在这里添加额外的跳转逻辑
      }
    })
    
    // 检查是否已经登录
    if (app.globalData.isLoggedIn) {
      console.log('[login] 用户已登录，返回上一页')
      wx.navigateBack()
    }
  },

  onUnload: function () {
    console.log('[login] 页面卸载，移除事件监听')
    // 移除事件监听
    app.offEvent('loginStateChanged', this._loginStateHandler)
  },

  // 登录（已废弃 - 统一使用微信登录）
  login: async function () {
    app.showError('请使用微信登录')
  },

  // 注册（已废弃 - 统一使用微信登录）
  register: async function () {
    app.showError('请使用微信登录')
  },

  // 提交表单
  onSubmit: function () {
    if (this.data.isLogin) {
      this.login()
    } else {
      this.register()
    }
  },

  // 微信登录
  wechatLogin: function () {
    this.setData({ loading: true })
    app.showLoading('微信登录中...')
    
    // 1. 先获取用户信息（必须在用户点击事件中同步调用）
    wx.getUserProfile({
      desc: '用于完善会员资料',
      success: async (profileRes) => {
        const userProfile = profileRes.userInfo
        console.log('用户信息:', userProfile)
        
        try {
          // 2. 获取微信登录code
          const loginResult = await wx.login()
          console.log(loginResult)
          
          if (loginResult.code) {
            // 3. 将code和用户信息一起发送到后端
            const result = await app.callContainer({
              path: '/api/v1/users/auto-login',
              method: 'POST',
              data: {
                code: loginResult.code,
                userInfo: {
                  nickname: userProfile.nickName,
                  avatarUrl: userProfile.avatarUrl,
                  gender: userProfile.gender.toString(), // 转换为字符串确保后端兼容
                  country: userProfile.country,
                  province: userProfile.province,
                  city: userProfile.city,
                  language: userProfile.language, // 添加语言字段
                  unionid: "" // 小程序无法获取unionid，后端有默认处理
                }
              }
            })
            
            app.hideLoading()
            
            // 添加详细的响应数据结构日志
            console.log('[login] ===== 响应数据结构分析 =====')
            console.log('[login] 完整响应对象类型:', typeof result)
            console.log('[login] 完整响应对象:', result)
            console.log('[login] result.code:', result.code)
            console.log('[login] result.success:', result.success)
            console.log('[login] result.message:', result.message)
            console.log('[login] result.data:', result.data)
            console.log('[login] result.data 类型:', typeof result.data)
            console.log('[login] ===== 响应数据结构分析结束 =====')
            
            // 检查响应数据结构 - 使用code字段判断登录状态
            if (result && result.code === 0) {
              console.log('[login] 登录成功，开始处理响应数据')
              console.log('[login] 完整响应数据:', JSON.stringify(result))
              console.log('[login] 响应中的data:', JSON.stringify(result.data))
              
              // 检查data是否存在
              if (!result.data) {
                console.error('[login] 响应中缺少data字段')
                app.showError('登录响应数据格式错误')
                return
              }
              
              // 添加更详细的data结构日志
              console.log('[login] ===== Data结构分析 =====')
              console.log('[login] result.data类型:', typeof result.data)
              console.log('[login] result.data内容:', result.data)
              console.log('[login] result.data.token:', result.data.token ? (typeof result.data.token === 'string' ? result.data.token.substring(0, 6) + '...' : JSON.stringify(result.data.token)) : '无token')
              console.log('[login] result.data中的其他字段:', Object.keys(result.data))
              console.log('[login] ===== Data结构分析结束 =====')
              
              // 保存用户信息和token
              // 检查token是否为对象，如果是则提取access_token和refresh_token
              let tokenToSave = result.data.token;
              let refreshTokenToSave = null;
              
              if (result.data.token && typeof result.data.token === 'object') {
                console.log('[login] 检测到token为对象，提取access_token和refresh_token')
                tokenToSave = result.data.token.access_token;
                refreshTokenToSave = result.data.token.refresh_token;
                console.log('[login] 提取的access_token:', tokenToSave ? tokenToSave.substring(0, 6) + '...' : '无access_token')
                console.log('[login] 提取的refresh_token:', refreshTokenToSave ? refreshTokenToSave.substring(0, 6) + '...' : '无refresh_token')
              }
              
              let userInfoToSave = {
                ...result.data,
                token: tokenToSave, // 使用提取的access_token
                refreshToken: refreshTokenToSave // 添加refreshToken
              }
              
              console.log('[login] ===== 用户信息保存前分析 =====')
              console.log('[login] 准备保存的用户信息:', JSON.stringify(userInfoToSave))
              console.log('[login] 用户信息对象键:', Object.keys(userInfoToSave))
              console.log('[login] 用户信息中是否有user字段:', 'user' in userInfoToSave)
              
              // 检查是否有嵌套的user对象
              if (userInfoToSave.user && typeof userInfoToSave.user === 'object') {
                console.log('[login] 检测到嵌套的user对象')
                console.log('[login] user对象内容:', JSON.stringify(userInfoToSave.user))
                console.log('[login] user对象键:', Object.keys(userInfoToSave.user))
                console.log('[login] user.nickname:', userInfoToSave.user.nickname)
                
                // 将嵌套的user对象的属性展开到外层
                userInfoToSave = {
                  ...userInfoToSave,
                  ...userInfoToSave.user
                }
                // 移除嵌套的user对象，避免重复
                delete userInfoToSave.user
                console.log('[login] 展开后的用户信息:', JSON.stringify(userInfoToSave))
              }
              
              // 确保必要的用户信息字段存在
              if (!userInfoToSave.nickname && userInfoToSave.nickName) {
                console.log('[login] 将nickName转换为nickname')
                userInfoToSave.nickname = userInfoToSave.nickName
              }
              
              if (!userInfoToSave.avatar && userInfoToSave.avatarUrl) {
                console.log('[login] 将avatarUrl转换为avatar')
                userInfoToSave.avatar = userInfoToSave.avatarUrl
              }
              
              console.log('[login] 直接访问nickname:', userInfoToSave.nickname)
              console.log('[login] 直接访问username:', userInfoToSave.username)
              console.log('[login] 直接访问avatar:', userInfoToSave.avatar)
              console.log('[login] ===== 用户信息保存前分析结束 =====')
              
              app.saveUserInfo(userInfoToSave)
              
              // 添加token存储日志
              console.log('[login] ===== Token存储验证 =====')
              console.log('[login] 响应中的token:', result.data.token ? (typeof result.data.token === 'string' ? result.data.token.substring(0, 6) + '...' : JSON.stringify(result.data.token)) : '无token')
              
              // 验证token是否正确存储
              const storedToken = wx.getStorageSync('token')
              console.log('[login] 从storage获取的token:', storedToken ? storedToken.substring(0, 6) + '...' : '无token')
              
              // 验证登录状态
              console.log('[login] 当前globalData.isLoggedIn:', app.globalData.isLoggedIn)
              console.log('[login] 当前globalData.userInfo:', JSON.stringify(app.globalData.userInfo))
              console.log('[login] ===== Token存储验证结束 =====')
              
              // 立即验证token有效性
              console.log('[login] ===== Token有效性验证 =====')
              try {
                const isValid = await app.checkTokenValid()
                console.log('[login] Token验证结果:', isValid ? '有效' : '无效')
                
                if (!isValid) {
                  console.error('[login] Token验证失败，清除用户信息')
                  app.clearUserInfo()
                  app.showError('登录失败，token无效')
                  return
                }
                console.log('[login] Token验证成功')
                console.log('[login] ===== Token有效性验证结束 =====')
                
                // 最终验证登录状态
                console.log('[login] ===== 最终登录状态验证 =====')
                console.log('[login] globalData.isLoggedIn:', app.globalData.isLoggedIn)
                console.log('[login] storage中的token:', wx.getStorageSync('token') ? '存在' : '不存在')
                console.log('[login] storage中的userInfo:', wx.getStorageSync('userInfo') ? '存在' : '不存在')
                
                // 检查所有必要的数据是否都已正确设置
                console.log('[login] ===== 最终数据验证 =====')
                console.log('[login] globalData.isLoggedIn:', app.globalData.isLoggedIn)
                console.log('[login] storage中的token:', wx.getStorageSync('token') ? '存在' : '不存在')
                console.log('[login] storage中的userInfo:', wx.getStorageSync('userInfo') ? '存在' : '不存在')
                
                if (!app.globalData.isLoggedIn) {
                  console.error('[login] 登录状态未正确设置')
                  app.showError('登录状态设置失败')
                  return
                }
                
                if (!wx.getStorageSync('token')) {
                  console.error('[login] Token未正确存储')
                  app.showError('Token存储失败')
                  return
                }
                
                if (!wx.getStorageSync('userInfo')) {
                  console.error('[login] 用户信息未正确存储')
                  app.showError('用户信息存储失败')
                  return
                }
                
                console.log('[login] 所有数据验证通过')
                console.log('[login] ===== 最终数据验证结束 =====')
                
                console.log('[login] 所有验证通过，显示登录成功')
                console.log('[login] ===== 最终登录状态验证结束 =====')
                
                app.showSuccess('登录成功')
                
                // 确保登录状态和用户信息已经正确设置
                console.log('[login] 最终验证登录状态...')
                console.log('[login] globalData.isLoggedIn:', app.globalData.isLoggedIn)
                console.log('[login] storage中的token:', wx.getStorageSync('token') ? '存在' : '不存在')
                console.log('[login] storage中的userInfo:', wx.getStorageSync('userInfo') ? '存在' : '不存在')
                
                // 跳转到个人中心
                console.log('[login] 准备跳转到个人中心页面')
                
                // 使用更短的延迟，但确保在showSuccess之后
                setTimeout(() => {
                  console.log('[login] 开始执行跳转')
                  console.log('[login] 当前登录状态:', app.globalData.isLoggedIn)
                  console.log('[login] 当前用户信息:', JSON.stringify(app.globalData.userInfo))
                  
                  // 首先尝试使用switchTab（因为profile在tabBar中）
                  console.log('[login] 尝试使用switchTab跳转')
                  wx.switchTab({
                    url: '/pages/profile/profile',
                    success: (res) => {
                      console.log('[login] switchTab跳转成功:', res)
                    },
                    fail: (err) => {
                      console.error('[login] switchTab跳转失败:', err)
                      console.log('[login] 尝试使用reLaunch跳转')
                      // 如果switchTab失败，尝试使用reLaunch
                      wx.reLaunch({
                        url: '/pages/profile/profile',
                        success: (res) => {
                          console.log('[login] reLaunch跳转成功:', res)
                        },
                        fail: (err) => {
                          console.error('[login] reLaunch跳转失败:', err)
                          console.log('[login] 最后尝试使用navigateTo跳转')
                          // 最后尝试使用navigateTo
                          wx.navigateTo({
                            url: '/pages/profile/profile',
                            success: (res) => {
                              console.log('[login] navigateTo跳转成功:', res)
                            },
                            fail: (err) => {
                              console.error('[login] 所有跳转方法都失败:', err)
                              app.showError('页面跳转失败，请手动返回')
                            }
                          })
                        }
                      })
                    },
                    complete: () => {
                      console.log('[login] 跳转操作完成')
                    }
                  })
                }, 800) // 减少延迟时间
              } catch (error) {
                console.error('[login] Token验证异常:', error)
                app.clearUserInfo()
                app.showError('登录验证异常，请重试')
              }
            } else {
              console.error('[login] ===== 登录失败分析 =====')
              console.error('[login] result.code:', result.code)
              console.error('[login] result.success:', result.success)
              console.error('[login] result.message:', result.message)
              console.error('[login] result.data:', result.data)
              console.error('[login] 完整响应对象:', result)
              console.error('[login] ===== 登录失败分析结束 =====')
              
              // 检查是否是响应格式问题
              if (result.code === undefined && result.message === 'success') {
                console.error('[login] 检测到响应格式问题：message为"success"但code字段不为0')
                app.showError('登录响应格式错误，请联系管理员')
              } else {
                app.showError(result.message || '微信登录失败')
              }
            }
          } else {
            throw new Error('获取微信登录code失败')
          }
        } catch (error) {
          app.hideLoading()
          app.showError('微信登录失败: ' + error.message)
          console.error('微信登录失败:', error)
        } finally {
          this.setData({ loading: false })
        }
      },
      fail: (error) => {
        app.hideLoading()
        app.showError('获取用户信息失败: ' + error.errMsg)
        console.error('获取用户信息失败:', error)
        this.setData({ loading: false })
      }
    })
  }
})