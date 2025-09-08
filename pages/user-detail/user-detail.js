// pages/user-detail/user-detail.js
const app = getApp()

Page({
  data: {
    userId: null,
    userInfo: null,
    loading: false
  },

  onLoad: function (options) {
    const userId = options.id
    if (userId) {
      this.setData({ userId: userId })
      this.loadUserInfo(userId)
    } else {
      app.showError('用户ID不能为空')
      wx.navigateBack()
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
        this.setData({
          userInfo: result.data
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

  // 编辑用户
  editUser: function () {
    wx.navigateTo({
      url: `/pages/user-edit/user-edit?id=${this.data.userId}`
    })
  },

  // 删除用户
  deleteUser: function () {
    const userInfo = this.data.userInfo
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除用户"${userInfo.nickname || userInfo.username}"吗？`,
      success: async (res) => {
        if (res.confirm) {
          await this.confirmDeleteUser()
        }
      }
    })
  },

  // 确认删除用户
  confirmDeleteUser: async function () {
    this.setData({ loading: true })

    try {
      app.showLoading('删除中...')

      const result = await app.callContainer({
        path: `/api/users/${this.data.userId}`,
        method: 'DELETE'
      })

      app.hideLoading()

      if (result.success) {
        app.showSuccess('删除成功')
        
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
            },
            fail: () => {
              // 使用版本安全的跳转方法
              getApp().globalData.safeNavigateToTab({
                url: '/pages/user-list/user-list'
              })
            }
          })
        }, 1500)
      } else {
        app.showError(result.message || '删除失败')
      }

    } catch (error) {
      app.hideLoading()
      app.showError('删除失败: ' + error.message)
      console.error('删除用户失败:', error)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 拨打电话
  makePhoneCall: function () {
    const phone = this.data.userInfo.phone
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone
      })
    } else {
      app.showError('该用户未设置手机号')
    }
  },

  // 发送邮件
  sendEmail: function () {
    const email = this.data.userInfo.email
    if (email) {
      wx.setClipboardData({
        data: email,
        success: () => {
          app.showSuccess('邮箱地址已复制到剪贴板')
        }
      })
    } else {
      app.showError('该用户未设置邮箱')
    }
  },

  // 分享功能
  onShareAppMessage: function () {
    const userInfo = this.data.userInfo
    return {
      title: `用户详情 - ${userInfo.nickname || userInfo.username}`,
      path: `/pages/user-detail/user-detail?id=${this.data.userId}`,
      imageUrl: userInfo.avatar || ''
    }
  }
})