// pages/profile/profile.js
const app = getApp()
const config = require('../../config.js')

Page({
  data: {
    userInfo: null,
    loading: false,
    isEditing: false,
    editForm: {
      nickname: '',
      email: '',
      phone: '',
      bio: ''
    },
    formErrors: {}
  },

  onLoad: function () {
    console.log('[profile] onLoad triggered')
    // 设置全局状态监听
    this.setupGlobalStateListener()
    // 初始加载用户信息
    this.updateUserInfo()
  },

  onShow: function () {
    console.log('[profile] onShow triggered')
    // 每次显示页面时更新用户信息
    this.updateUserInfo()
  },
  
  onUnload: function() {
    // 移除事件监听
    app.offEvent('userInfoChanged', this.userInfoChangeHandler)
    app.offEvent('loginStateChanged', this.loginStateChangeHandler)
  },
  
  // 设置全局状态监听
  setupGlobalStateListener: function() {
    const that = this
    // 用户信息变化处理
    this.userInfoChangeHandler = function(userInfo) {
      console.log('[profile] ===== 用户信息变化事件处理 =====')
      console.log('[profile] 接收到的用户信息:', userInfo)
      console.log('[profile] 用户信息类型:', typeof userInfo)
      
      if (userInfo) {
        console.log('[profile] 用户信息对象键:', Object.keys(userInfo))
        console.log('[profile] 用户信息中是否有user字段:', 'user' in userInfo)
        
        // 检查是否有嵌套的user对象
        if (userInfo.user && typeof userInfo.user === 'object') {
          console.log('[profile] 检测到嵌套的user对象')
          console.log('[profile] user对象内容:', userInfo.user)
          console.log('[profile] user对象键:', Object.keys(userInfo.user))
          console.log('[profile] user.nickname:', userInfo.user.nickname)
        }
        
        console.log('[profile] 直接访问nickname:', userInfo.nickname)
        console.log('[profile] 直接访问username:', userInfo.username)
        console.log('[profile] 直接访问avatar:', userInfo.avatar)
        
        // 确定要使用的用户信息
        let effectiveUserInfo = userInfo
        if (userInfo.user && typeof userInfo.user === 'object') {
          console.log('[profile] 使用嵌套的user对象作为用户信息')
          effectiveUserInfo = userInfo.user
        }
        
        // 确保必要的用户信息字段存在
        if (!effectiveUserInfo.nickname && effectiveUserInfo.nickName) {
          console.log('[profile] 将nickName转换为nickname')
          effectiveUserInfo.nickname = effectiveUserInfo.nickName
        }
        
        if (!effectiveUserInfo.avatar && effectiveUserInfo.avatarUrl) {
          console.log('[profile] 将avatarUrl转换为avatar')
          effectiveUserInfo.avatar = effectiveUserInfo.avatarUrl
        }
        
        console.log('[profile] 最终使用的用户信息:', effectiveUserInfo)
        console.log('[profile] ===== 用户信息变化事件处理结束 =====')
        
        that.setData({
          userInfo: effectiveUserInfo,
          editForm: {
            nickname: effectiveUserInfo?.nickname || '',
            email: effectiveUserInfo?.email || '',
            phone: effectiveUserInfo?.phone || '',
            bio: effectiveUserInfo?.bio || ''
          }
        })
      } else {
        console.warn('[profile] 用户信息变化事件接收到空数据')
        console.log('[profile] ===== 用户信息变化事件处理结束 =====')
      }
    }
    
    // 登录状态变化处理
    this.loginStateChangeHandler = function(isLoggedIn) {
      console.log(`[profile] 登录状态变化: ${isLoggedIn}`)
      if (!isLoggedIn) {
        console.warn('[profile] 用户已登出，跳转到登录页')
        wx.navigateTo({ url: '/pages/login/login' })
      }
    }
    
    // 注册事件监听
    app.onEvent('userInfoChanged', this.userInfoChangeHandler)
    app.onEvent('loginStateChanged', this.loginStateChangeHandler)
  },
  
  // 更新用户信息
  updateUserInfo: function() {
    console.log('[profile] updateUserInfo started')
    
    // 检查登录状态
    if (!app.globalData.isLoggedIn) {
      console.warn('[profile] 用户未登录，跳转到登录页面')
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    
    // 直接使用全局用户信息
    const userInfo = app.globalData.userInfo
    console.log('[profile] ===== 用户信息结构分析 =====')
    console.log('[profile] 当前用户信息:', userInfo)
    console.log('[profile] 用户信息类型:', typeof userInfo)
    
    if (userInfo) {
      console.log('[profile] 用户信息对象键:', Object.keys(userInfo))
      console.log('[profile] 用户信息中是否有user字段:', 'user' in userInfo)
      
      // 检查是否有嵌套的user对象
      if (userInfo.user) {
        console.log('[profile] 检测到嵌套的user对象')
        console.log('[profile] user对象内容:', userInfo.user)
        console.log('[profile] user对象键:', Object.keys(userInfo.user))
        console.log('[profile] user.nickname:', userInfo.user.nickname)
      }
      
      console.log('[profile] 直接访问nickname:', userInfo.nickname)
      console.log('[profile] 直接访问username:', userInfo.username)
      console.log('[profile] 直接访问avatar:', userInfo.avatar)
      
      // 确定要使用的用户信息
      let effectiveUserInfo = userInfo
      if (userInfo.user && typeof userInfo.user === 'object') {
        console.log('[profile] 使用嵌套的user对象作为用户信息')
        effectiveUserInfo = userInfo.user
      }
      
      // 确保必要的用户信息字段存在
      if (!effectiveUserInfo.nickname && effectiveUserInfo.nickName) {
        console.log('[profile] 将nickName转换为nickname')
        effectiveUserInfo.nickname = effectiveUserInfo.nickName
      }
      
      if (!effectiveUserInfo.avatar && effectiveUserInfo.avatarUrl) {
        console.log('[profile] 将avatarUrl转换为avatar')
        effectiveUserInfo.avatar = effectiveUserInfo.avatarUrl
      }
      
      console.log('[profile] 最终使用的用户信息:', effectiveUserInfo)
      console.log('[profile] ===== 用户信息结构分析结束 =====')
      
      this.setData({
        userInfo: effectiveUserInfo,
        editForm: {
          nickname: effectiveUserInfo.nickname || '',
          email: effectiveUserInfo.email || '',
          phone: effectiveUserInfo.phone || '',
          bio: effectiveUserInfo.bio || ''
        }
      })
      console.log('[profile] 用户信息更新完成')
    } else {
      console.warn('[profile] 全局用户信息为空')
      console.log('[profile] ===== 用户信息结构分析结束 =====')
    }
  },

  // 切换编辑模式
  toggleEdit: function () {
    this.setData({
      isEditing: !this.data.isEditing,
      formErrors: {}
    })
  },

  // 输入昵称
  onNicknameInput: function (e) {
    this.setData({
      'editForm.nickname': e.detail.value,
      'formErrors.nickname': ''
    })
  },

  // 输入邮箱
  onEmailInput: function (e) {
    this.setData({
      'editForm.email': e.detail.value,
      'formErrors.email': ''
    })
  },

  // 输入手机号
  onPhoneInput: function (e) {
    this.setData({
      'editForm.phone': e.detail.value,
      'formErrors.phone': ''
    })
  },

  // 输入个人简介
  onBioInput: function (e) {
    this.setData({
      'editForm.bio': e.detail.value,
      'formErrors.bio': ''
    })
  },

  // 验证表单
  validateForm: function () {
    const errors = {}
    const form = this.data.editForm

    if (!form.nickname.trim()) {
      errors.nickname = '请输入昵称'
    } else if (form.nickname.length > 20) {
      errors.nickname = '昵称不能超过20个字符'
    }

    if (form.email && !this.isValidEmail(form.email)) {
      errors.email = '请输入有效的邮箱地址'
    }

    if (form.phone && !this.isValidPhone(form.phone)) {
      errors.phone = '请输入有效的手机号码'
    }

    if (form.bio && form.bio.length > 200) {
      errors.bio = '个人简介不能超过200个字符'
    }

    this.setData({
      formErrors: errors
    })

    return Object.keys(errors).length === 0
  },

  // 验证邮箱格式
  isValidEmail: function (email) {
    // 更全面的邮箱验证正则
    const reg = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
    return reg.test(email)
  },

  // 验证手机号格式
  isValidPhone: function (phone) {
    // 支持国际手机号（至少8位数字）
    if (!phone) return true // 允许为空
    const reg = /^\d{8,15}$/
    return reg.test(phone)
  },

  // 保存用户信息
  saveProfile: async function () {
    // 防重提交检查
    if (this.data.loading) {
      return
    }

    if (!this.validateForm()) {
      return
    }

    this.setData({ loading: true })

    try {
      app.showLoading('保存中...')

      const result = await app.callContainer({
        path: '/api/v1/users/me',
        method: 'PUT',
        data: this.data.editForm
      })

      app.hideLoading()

      if (result.success) {
        // 更新本地用户信息
        const updatedUserInfo = {
          ...this.data.userInfo,
          ...this.data.editForm
        }
        app.saveUserInfo(updatedUserInfo)

        this.setData({
          userInfo: updatedUserInfo,
          isEditing: false
        })

        app.showSuccess('保存成功')
      } else {
        app.showError(result.message || '保存失败')
      }

    } catch (error) {
      app.hideLoading()
      app.showError('保存失败: ' + error.message)
      console.error('保存用户信息失败:', error)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 取消编辑
  cancelEdit: function () {
    this.setData({
      isEditing: false,
      editForm: {
        nickname: this.data.userInfo.nickname || '',
        email: this.data.userInfo.email || '',
        phone: this.data.userInfo.phone || '',
        bio: this.data.userInfo.bio || ''
      },
      formErrors: {}
    })
  },

  // 选择头像
  chooseAvatar: function () {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      maxDuration: 30,
      camera: 'back',
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        this.uploadAvatar(tempFilePath)
      }
    })
  },

  // 上传头像
  uploadAvatar: async function (filePath) {
    this.setData({ loading: true })

    try {
      app.showLoading('上传中...')

      // 先上传文件获取临时链接
      const uploadResult = await wx.uploadFile({
        url: `${config.uploadBaseUrl}/upload`, // 使用配置文件的上传地址
        filePath: filePath,
        name: 'avatar',
        formData: {
          'userId': this.data.userInfo.id
        }
      })

      const uploadData = JSON.parse(uploadResult.data)

      if (uploadData.success) {
        // 更新用户头像
        const result = await app.callContainer({
          path: '/api/users/avatar',
          method: 'PUT',
          data: {
            avatar: uploadData.url
          }
        })

        app.hideLoading()

        if (result.success) {
          // 更新本地用户信息
          const updatedUserInfo = {
            ...this.data.userInfo,
            avatar: uploadData.url
          }
          app.saveUserInfo(updatedUserInfo)

          this.setData({
            userInfo: updatedUserInfo
          })

          app.showSuccess('头像上传成功')
        } else {
          app.showError(result.message || '头像更新失败')
        }
      } else {
        throw new Error(uploadData.message || '文件上传失败')
      }

    } catch (error) {
      app.hideLoading()
      app.showError('上传失败: ' + error.message)
      console.error('上传头像失败:', error)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 退出登录
  logout: function () {
    console.log('[profile] Logout initiated')
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          console.log('[profile] User confirmed logout')
          app.clearUserInfo()
          // 清除页面缓存
          wx.reLaunch({
            url: '/pages/index/index'
          })
          app.showSuccess('已退出登录')
        } else {
          console.log('[profile] User canceled logout')
        }
      },
      fail: (err) => {
        console.error('[profile] Logout modal failed:', err)
      }
    })
  }
})
