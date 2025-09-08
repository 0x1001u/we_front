// pages/user-edit/user-edit.js
const app = getApp()
const { checkLoginAndRedirect } = require('../../utils/auth.js')

Page({
  data: {
    userId: null,
    isEdit: false, // true为编辑，false为新增
    loading: false,
    form: {
      username: '',
      password: '',
      nickname: '',
      email: '',
      phone: '',
      bio: '',
      is_admin: false
    },
    formErrors: {},
    showPassword: false
  },

  onLoad: function (options) {
    // 检查登录状态，如果未登录则跳转到登录页面
    if (!checkLoginAndRedirect()) {
      return
    }
    
    const userId = options.id
    
    if (userId) {
      this.setData({
        userId: userId,
        isEdit: true
      })
      this.loadUserInfo(userId)
    }
  },

  // 加载用户信息
  loadUserInfo: async function (userId) {
    this.setData({ loading: true })

    try {
      app.showLoading('加载用户信息...')

      const result = await app.callContainer({
        path: `/api/users/${userId}`,
        method: 'GET'
      })

      app.hideLoading()

      if (result.success) {
        const userInfo = result.data
        this.setData({
          form: {
            username: userInfo.username,
            password: '', // 编辑时不显示密码
            nickname: userInfo.nickname || '',
            email: userInfo.email || '',
            phone: userInfo.phone || '',
            bio: userInfo.bio || '',
            is_admin: userInfo.is_admin || false
          }
        })
      } else {
        app.showError(result.message || '加载用户信息失败')
        wx.navigateBack()
      }

    } catch (error) {
      app.hideLoading()
      app.showError('加载用户信息失败: ' + error.message)
      console.error('加载用户信息失败:', error)
      wx.navigateBack()
    } finally {
      this.setData({ loading: false })
    }
  },

  // 输入用户名
  onUsernameInput: function (e) {
    this.setData({
      'form.username': e.detail.value,
      'formErrors.username': ''
    })
  },

  // 输入密码
  onPasswordInput: function (e) {
    this.setData({
      'form.password': e.detail.value,
      'formErrors.password': ''
    })
  },

  // 输入昵称
  onNicknameInput: function (e) {
    this.setData({
      'form.nickname': e.detail.value,
      'formErrors.nickname': ''
    })
  },

  // 输入邮箱
  onEmailInput: function (e) {
    this.setData({
      'form.email': e.detail.value,
      'formErrors.email': ''
    })
  },

  // 输入手机号
  onPhoneInput: function (e) {
    this.setData({
      'form.phone': e.detail.value,
      'formErrors.phone': ''
    })
  },

  // 输入个人简介
  onBioInput: function (e) {
    this.setData({
      'form.bio': e.detail.value,
      'formErrors.bio': ''
    })
  },

  // 切换管理员权限
  onAdminChange: function (e) {
    this.setData({
      'form.is_admin': e.detail.value
    })
  },

  // 切换密码显示
  togglePassword: function () {
    this.setData({
      showPassword: !this.data.showPassword
    })
  },

  // 验证表单
  validateForm: function () {
    const errors = {}
    const form = this.data.form

    if (!form.username.trim()) {
      errors.username = '请输入用户名'
    } else if (form.username.length < 3 || form.username.length > 20) {
      errors.username = '用户名长度为3-20个字符'
    }

    if (!this.data.isEdit && !form.password.trim()) {
      errors.password = '请输入密码'
    } else if (form.password && form.password.length < 6) {
      errors.password = '密码至少6位'
    }

    if (form.nickname && form.nickname.length > 20) {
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
    const reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return reg.test(email)
  },

  // 验证手机号格式
  isValidPhone: function (phone) {
    const reg = /^1[3-9]\d{9}$/
    return reg.test(phone)
  },

  // 保存用户
  saveUser: async function () {
    if (!this.validateForm()) {
      return
    }

    this.setData({ loading: true })

    try {
      app.showLoading(this.data.isEdit ? '保存中...' : '创建中...')

      const formData = { ...this.data.form }
      
      // 编辑时，如果密码为空则不更新密码
      if (this.data.isEdit && !formData.password.trim()) {
        delete formData.password
      }

      const result = await app.callContainer({
        path: this.data.isEdit ? `/api/users/${this.data.userId}` : '/api/users',
        method: this.data.isEdit ? 'PUT' : 'POST',
        data: formData
      })

      app.hideLoading()

      if (result.success) {
        app.showSuccess(this.data.isEdit ? '保存成功' : '创建成功')
        
        // 返回用户列表页
        setTimeout(() => {
          wx.navigateBack({
            success: () => {
              // 通知列表页刷新数据
              const pages = getCurrentPages()
              const prevPage = pages[pages.length - 2]
              if (prevPage && prevPage.route === 'pages/user-list/user-list') {
                prevPage.loadUsers(true)
              }
            }
          })
        }, 1500)
      } else {
        app.showError(result.message || (this.data.isEdit ? '保存失败' : '创建失败'))
      }

    } catch (error) {
      app.hideLoading()
      app.showError((this.data.isEdit ? '保存' : '创建') + '失败: ' + error.message)
      console.error('保存用户失败:', error)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 取消
  cancel: function () {
    wx.navigateBack()
  }
})