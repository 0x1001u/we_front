// pages/room-order/room-order.js
const app = getApp()
const { checkLoginAndRedirect } = require('../../utils/auth.js')

Page({
  data: {
    // 订单状态筛选
    statusTabs: [
      { key: 'all', name: '全部', count: 0 },
      { key: 'pending', name: '待支付', count: 0 },
      { key: 'confirmed', name: '已确认', count: 0 },
      { key: 'using', name: '使用中', count: 0 },
      { key: 'completed', name: '已完成', count: 0 },
      { key: 'cancelled', name: '已取消', count: 0 }
    ],
    
    // 包间ID到门ID的映射
    roomToDoorMap: {
      1: 16,
      2: 10,
      3: 15,
      4: 9,
      5: 11,
      6: 14,
      7: 12
    },
    
    currentStatus: 'all',
    
    // 订单列表数据 - 将从后端获取
    orderList: [],
    
    filteredOrderList: [],
    loading: false,
    refreshing: false,
    currentPage: 1,
    pageSize: 10,
    hasMore: true,
    emptyStateText: '暂无订单'
  },

  // 检查当前时间是否在预订时间前5分钟到结束时间之间
  // 返回状态字符串: 'available' - 可开门, 'not_started' - 未到时间, 'expired' - 已经过期
  checkOpenDoorTime: function(startTime, endTime) {
    if (!startTime || !endTime) {
      console.log('时间参数缺失，无法检查开门时间')
      return 'expired'
    }
    
    // 调试日志：检查参数类型
    console.log('checkOpenDoorTime 参数:', {
      startTime: startTime,
      startTimeType: typeof startTime,
      endTime: endTime,
      endTimeType: typeof endTime
    })

    // 获取当前时间
    const now = new Date()
    const currentTime = now.getTime()

    // 解析开始时间和结束时间
    // 支持时间戳（数字）和字符串格式
    let startDate, endDate

    if (typeof startTime === 'number') {
      // 处理时间戳格式 - 后端返回的是秒级时间戳，需要转换为毫秒
      startDate = new Date(startTime * 1000)
      endDate = new Date(endTime * 1000)
    } else if (typeof startTime === 'string' && startTime.includes('-') && startTime.includes(':')) {
      // 处理完整日期时间字符串格式
      startDate = new Date(startTime)
      endDate = new Date(endTime)
    } else {
      // 处理时间字符串格式（如 "HH:MM"）
      const today = new Date()
      const year = today.getFullYear()
      const month = today.getMonth() + 1
      const day = today.getDate()
      
      // 确保 startTime 和 endTime 是字符串
      const startTimeStr = String(startTime)
      const endTimeStr = String(endTime)
      
      startDate = new Date(`${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')} ${startTimeStr}`)
      endDate = new Date(`${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')} ${endTimeStr}`)
    }

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      console.log('时间解析失败', startTime, endTime)
      return 'expired'
    }

    // 计算开始时间前5分钟
    const startTimeWithBuffer = new Date(startDate.getTime() - 5 * 60 * 1000)

    console.log('时间检查详情:', {
      当前时间: new Date(currentTime),
      开始时间: startDate,
      结束时间: endDate,
      开始时间前5分钟: startTimeWithBuffer,
      是否在时间范围内: currentTime >= startTimeWithBuffer.getTime() && currentTime <= endDate.getTime()
    })

    // 检查当前时间状态
    if (currentTime < startTimeWithBuffer.getTime()) {
      return 'not_started' // 未到时间
    } else if (currentTime > endDate.getTime()) {
      return 'expired' // 已经过期
    } else {
      return 'available' // 可开门
    }
  },

  // 格式化时间戳为可读时间
  formatTime: function(timestamp, format = 'HH:MM') {
    if (!timestamp) return ''
    
    // 处理秒级时间戳（后端返回的是秒级）
    const timestampMs = typeof timestamp === 'number' ? timestamp * 1000 : timestamp
    const date = new Date(timestampMs)
    
    if (isNaN(date.getTime())) return String(timestamp)
    
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    
    if (format === 'HH:MM') {
      return `${hours}:${minutes}`
    } else if (format === 'YYYY-MM-DD') {
      const year = date.getFullYear()
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    
    return `${hours}:${minutes}`
  },

  onLoad: function () {
    console.log('订单页面加载')
    // 检查登录状态，如果未登录则跳转到登录页面
    if (!checkLoginAndRedirect()) {
      return
    }
    this.loadOrders()
  },

  onShow: function () {
    console.log('订单页面显示')
    // 检查登录状态，如果未登录则跳转到登录页面
    if (!checkLoginAndRedirect()) {
      return
    }
    // 页面显示时刷新数据
    this.loadOrders()
    
    // 延迟检查数据状态
    setTimeout(() => {
      console.log('==== 页面数据状态检查 ====')  
      console.log('当前订单列表:', this.data.orderList)
      console.log('当前过滤订单列表:', this.data.filteredOrderList)
      console.log('当前状态:', this.data.currentStatus)
      
      // 检查是否有待支付订单
      const pendingOrders = this.data.orderList.filter(order => order.status === 'pending')
      console.log('待支付订单:', pendingOrders)
      
      if (pendingOrders.length > 0) {
        pendingOrders.forEach(order => {
          console.log(`订单${order.id}的按钮状态:`, {
            canPay: order.canPay,
            canCancel: order.canCancel,
            status: order.status,
            statusText: order.statusText
          })
        })
      } else {
        console.log('没有待支付订单')
      }
    }, 1000)
  },

  // 加载订单数据
  loadOrders: async function (refresh = false) {
    try {
      if (refresh) {
        this.setData({
          currentPage: 1,
          hasMore: true,
          refreshing: true
        })
      }
      
      this.setData({
        loading: true
      })
      
      console.log('开始获取订单列表...')
      const result = await app.callContainer({
        path: '/api/v1/bookings/me?page=1&size=20',
        method: 'GET'
      })
      
      console.log('订单列表获取成功:', result)
      
      // 处理后端数据为前端所需格式
      const orderList = result.bookings ? result.bookings.map(booking => {
        console.log('处理订单数据:', booking)
        console.log('订单时间字段类型:', {
          start_time: booking.start_time,
          start_time_type: typeof booking.start_time,
          end_time: booking.end_time,
          end_time_type: typeof booking.end_time
        })
        
        // 状态映射
        const statusMap = {
          'pending': { status: 'pending', statusText: '待支付' },
          'confirmed': { status: 'confirmed', statusText: '已确认' },
          'using': { status: 'using', statusText: '使用中' },
          'completed': { status: 'completed', statusText: '已完成' },
          'cancelled': { status: 'cancelled', statusText: '已取消' }
        }
        
        const statusInfo = statusMap[booking.status] || { status: booking.status, statusText: booking.status }
        
        // 计算操作按钮显示
        const canCancel = booking.status === 'pending' || booking.status === 'confirmed'
        const canPay = booking.status === 'pending'
        const canRate = booking.status === 'completed' && !booking.is_rated
        
        console.log(`订单${booking.id}的按钮状态:`, {
          status: booking.status,
          canCancel,
          canPay,
          canRate
        })
        
        const openDoorStatus = this.checkOpenDoorTime(booking.start_time, booking.end_time)
        const canOpenDoor = openDoorStatus === 'available'
        
        const orderItem = {
          id: booking.id,
          roomId: booking.room_id || 0, // 添加roomId用于映射门ID
          roomName: booking.room_name || '',
          roomImage: booking.room_image || 'https://7869-xinghui-5gu72dh42d4467d9-1371472549.tcb.qcloud.la/logo.png?sign=6d60705a773e6720c3c3c795e8b39e69&t=1756788349?w=400&h=300&fit=crop',
          storeName: booking.store_name || '星辉棋牌室',
          bookingDate: booking.booking_date || '',
          startTime: booking.start_time || '',
          endTime: booking.end_time || '',
          formattedStartTime: this.formatTime(booking.start_time),
          formattedEndTime: this.formatTime(booking.end_time),
          duration: booking.duration || 0,
          totalAmount: booking.final_amount || 0,
          originalAmount: booking.original_amount || 0,
          discount: booking.discount_amount || 0,
          status: statusInfo.status,
          statusText: statusInfo.statusText,
          createTime: booking.created_at || '',
          capacity: '', // 需要从包间信息获取
          features: [], // 需要从包间信息获取
          canCancel: canCancel,
          canPay: canPay,
          canRate: canRate,
          canOpenDoor: canOpenDoor,
          openDoorStatus: openDoorStatus
        }
        
        console.log('最终的订单项目:', orderItem)
        return orderItem
      }) : []
      
      this.setData({
        orderList: orderList,
        loading: false,
        refreshing: false
      })
      
      // 更新过滤和统计
      this.filterOrders()
      this.updateStatusCounts()
      
    } catch (error) {
      console.error('获取订单列表失败:', error)
      this.setData({
        loading: false,
        refreshing: false
      })
      wx.showToast({
        title: '获取订单信息失败',
        icon: 'none'
      })
    }
  },

  // 状态标签切换
  onStatusTabChange: function (e) {
    const status = e.currentTarget.dataset.status
    
    this.setData({
      currentStatus: status
    })
    
    this.filterOrders()
  },

  // 过滤订单
  filterOrders: function () {
    const { orderList, currentStatus, statusTabs } = this.data
    let filteredList = orderList
    
    console.log('过滤前的订单列表:', orderList)
    console.log('当前状态筛选:', currentStatus)
    
    if (currentStatus !== 'all') {
      filteredList = orderList.filter(order => order.status === currentStatus)
    }
    
    console.log('过滤后的订单列表:', filteredList)
    
    // 验证按钮状态
    filteredList.forEach(order => {
      console.log(`订单${order.id}的按钮状态:`, {
        canCancel: order.canCancel,
        canPay: order.canPay,
        canRate: order.canRate,
        status: order.status
      })
    })
    
    // 计算空状态文本
    let emptyStateText = '暂无订单'
    if (currentStatus !== 'all') {
      const currentTab = statusTabs.find(tab => tab.key === currentStatus)
      if (currentTab) {
        emptyStateText = `暂无${currentTab.name}订单`
      }
    }
    
    this.setData({
      filteredOrderList: filteredList,
      emptyStateText: emptyStateText
    })
    
    console.log('setData后的filteredOrderList:', this.data.filteredOrderList)
  },

  // 更新状态计数
  updateStatusCounts: function () {
    const { orderList, statusTabs } = this.data
    const counts = {}
    
    // 统计各状态订单数量
    counts.all = orderList.length
    counts.pending = orderList.filter(order => order.status === 'pending').length
    counts.confirmed = orderList.filter(order => order.status === 'confirmed').length
    counts.using = orderList.filter(order => order.status === 'using').length
    counts.completed = orderList.filter(order => order.status === 'completed').length
    counts.cancelled = orderList.filter(order => order.status === 'cancelled').length
    
    // 更新标签数据
    const updatedTabs = statusTabs.map(tab => ({
      ...tab,
      count: counts[tab.key] || 0
    }))
    
    this.setData({
      statusTabs: updatedTabs
    })
  },

  // 查看订单详情
  viewOrderDetail: function (e) {
    const orderId = e.currentTarget.dataset.id
    
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${orderId}`
    })
  },

  // 支付订单
  payOrder: function (e) {
    console.log('==== 支付按钮被点击 ====', e)
    console.log('事件对象:', e)
    console.log('事件类型:', e.type)
    console.log('currentTarget:', e.currentTarget)
    console.log('dataset:', e.currentTarget ? e.currentTarget.dataset : 'null')
    
    const orderId = e.currentTarget.dataset.id
    console.log('获取到的订单ID:', orderId)
    console.log('订单ID类型:', typeof orderId)
    
    if (!orderId) {
      console.error('订单ID为空')
      wx.showToast({
        title: '订单ID获取失败',
        icon: 'none'
      })
      return
    }
    
    console.log('当前订单列表:', this.data.orderList)
    console.log('当前过滤订单列表:', this.data.filteredOrderList)
    
    const order = this.data.orderList.find(o => o.id == orderId)
    console.log('找到的订单信息:', order)
    
    if (!order) {
      console.error('在orderList中未找到订单:', orderId)
      // 尝试从过滤列表中查找
      const filteredOrder = this.data.filteredOrderList.find(o => o.id == orderId)
      console.log('在filteredOrderList中查找结果:', filteredOrder)
      
      wx.showToast({
        title: '订单信息不存在',
        icon: 'none'
      })
      return
    }
    
    console.log('订单按钮状态检查:', {
      canPay: order.canPay,
      canCancel: order.canCancel,
      status: order.status
    })
    
    console.log('显示支付确认对话框')
    wx.showModal({
      title: '确认支付',
      content: `订单金额：￥${order.totalAmount}`,
      success: (res) => {
        console.log('用户选择结果:', res)
        if (res.confirm) {
          this.processPayment(orderId)
        }
      }
    })
  },

  // 处理支付
  processPayment: async function (orderId) {
    try {
      wx.showLoading({
        title: '发起支付中...'
      })
      
      console.log('开始支付处理，订单ID:', orderId)
      
      // 获取用户token
      const token = wx.getStorageSync('token')
      if (!token) {
        throw new Error('未找到登录token，请重新登录')
      }
      
      // 获取用户信息和openid
      let userInfo = app.globalData.userInfo
      if (!userInfo) {
        // 尝试从存储中获取
        userInfo = wx.getStorageSync('userInfo')
        if (userInfo) {
          app.globalData.userInfo = userInfo
        }
      }
      
      // 如果仍然没有openid，尝试获取
      if (!userInfo || !userInfo.openid) {
        console.log('未找到openid，尝试获取...')
        
        // 获取登录code
        const loginResult = await wx.login()
        if (!loginResult.code) {
          throw new Error('获取登录code失败')
        }
        
        // 调用后端获取openid接口
        const openidResult = await app.callContainer({
          path: '/api/v1/payment/getOpenid',
          method: 'POST',
          data: {
            code: loginResult.code
          }
        })
        
        if (openidResult.errcode === 0 && openidResult.openid) {
          // 更新用户信息中openid
          userInfo = userInfo || {}
          userInfo.openid = openidResult.openid
          app.globalData.userInfo = userInfo
          wx.setStorageSync('userInfo', userInfo)
          console.log('成功获取openid:', openidResult.openid)
        } else {
          throw new Error('获取openid失败')
        }
      }
      
      console.log('用户信息验证通过，openid:', userInfo.openid)
      
      // 查找订单信息
      const order = this.data.orderList.find(o => o.id == orderId)
      if (!order) {
        throw new Error('订单信息不存在')
      }
      
      // 生成支付订单号
      const timestamp = Date.now()
      const random = Math.floor(Math.random() * 10000)
      const outTradeNo = `ORDER${timestamp}${random}`
      
      // 构建支付请求数据
      const paymentRequest = {
        openid: userInfo.openid,
        body: `棋牌室预订-${order.roomName}`,
        out_trade_no: outTradeNo,
        total_fee: Math.round(order.totalAmount * 100), // 转换为分
        booking_id: orderId  // 新增字段，用于后端更新booking的payment_order_id
      }
      
      console.log('支付请求数据:', paymentRequest)
      
      // 调用后端统一下单接口
      const result = await app.callContainer({
        path: '/api/v1/payment/unifiedOrder',
        method: 'POST',
        data: paymentRequest,
        header: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      console.log('统一下单结果:', result)
      
      wx.hideLoading()
      
      if (result.code === 0 && result.data.errcode === 0) {
        const paymentData = result.data.payment
        console.log('支付参数:', paymentData)
        
        // 调用微信支付
        wx.requestPayment({
          timeStamp: paymentData.timeStamp,
          nonceStr: paymentData.nonceStr,
          package: paymentData.package,
          signType: paymentData.signType,
          paySign: paymentData.paySign,
          success: async (res) => {
            console.log('支付成功:', res)
            
            wx.showToast({
              title: '支付成功',
              icon: 'success'
            })
            
            // 重新加载订单列表
            await this.loadOrders()
          },
          fail: (err) => {
            console.error('支付失败:', err)
            if (err.errMsg.includes('cancel')) {
              wx.showToast({
                title: '支付已取消',
                icon: 'none'
              })
            } else {
              wx.showToast({
                title: '支付失败: ' + err.errMsg,
                icon: 'none'
              })
            }
          }
        })
      } else {
        const errorMsg = result.data?.errmsg || result.message || '统一下单失败'
        throw new Error(errorMsg)
      }
      
    } catch (error) {
      console.error('支付失败:', error)
      wx.hideLoading()
      
      wx.showToast({
        title: '支付失败: ' + error.message,
        icon: 'none',
        duration: 3000
      })
      
      // 如果是登录相关问题，跳转到登录页面
      if (error.message.includes('登录') || error.message.includes('token')) {
        setTimeout(() => {
          wx.navigateTo({
            url: '/pages/login/login'
          })
        }, 2000)
      }
    }
  },

  // 取消订单
  cancelOrder: function (e) {
    console.log('==== 取消订单按钮被点击 ====', e)
    console.log('事件对象:', e)
    console.log('事件类型:', e.type)
    console.log('currentTarget:', e.currentTarget)
    console.log('dataset:', e.currentTarget ? e.currentTarget.dataset : 'null')
    
    const orderId = e.currentTarget.dataset.id
    console.log('获取到的订单ID:', orderId)
    console.log('订单ID类型:', typeof orderId)
    
    if (!orderId) {
      console.error('订单ID为空')
      wx.showToast({
        title: '订单ID获取失败',
        icon: 'none'
      })
      return
    }
    
    console.log('当前订单列表:', this.data.orderList)
    console.log('当前过滤订单列表:', this.data.filteredOrderList)
    
    const order = this.data.orderList.find(o => o.id == orderId)
    console.log('找到的订单信息:', order)
    
    if (!order) {
      console.error('在orderList中未找到订单:', orderId)
      // 尝试从过滤列表中查找
      const filteredOrder = this.data.filteredOrderList.find(o => o.id == orderId)
      console.log('在filteredOrderList中查找结果:', filteredOrder)
      
      wx.showToast({
        title: '订单信息不存在',
        icon: 'none'
      })
      return
    }
    
    console.log('订单按钮状态检查:', {
      canPay: order.canPay,
      canCancel: order.canCancel,
      status: order.status
    })
    
    console.log('显示取消确认对话框')
    wx.showModal({
      title: '取消订单',
      content: '确定要取消这个订单吗？',
      success: (res) => {
        console.log('用户选择结果:', res)
        if (res.confirm) {
          this.processCancelOrder(orderId)
        }
      }
    })
  },

  // 处理取消订单
  processCancelOrder: async function (orderId) {
    try {
      wx.showLoading({
        title: '取消中...'
      })
      
      console.log('开始取消订单:', orderId)
      const result = await app.callContainer({
        path: `/api/v1/bookings/${orderId}/cancel`,
        method: 'PUT'
      })
      
      console.log('订单取消成功:', result)
      
      wx.hideLoading()
      
      // 重新加载订单列表
      await this.loadOrders()
      
      wx.showToast({
        title: '订单已取消',
        icon: 'success'
      })
      
    } catch (error) {
      console.error('取消订单失败:', error)
      wx.hideLoading()
      wx.showToast({
        title: '取消失败，请稍后重试',
        icon: 'none'
      })
    }
  },

  // 评价订单
  rateOrder: function (e) {
    console.log('评价按钮被点击', e)
    e.stopPropagation() // 阻止事件冒泡
    
    const orderId = e.currentTarget.dataset.id
    console.log('获取到的订单ID:', orderId)
    
    if (!orderId) {
      console.error('订单ID为空')
      wx.showToast({
        title: '订单ID获取失败',
        icon: 'none'
      })
      return
    }
    
    console.log('跳转到评价页面')
    wx.navigateTo({
      url: `/pages/order-rate/order-rate?id=${orderId}`
    })
  },

  // 再次预订
  bookAgain: function (e) {
    console.log('再次预订按钮被点击', e)
    e.stopPropagation() // 阻止事件冒泡
    
    const orderId = e.currentTarget.dataset.id
    console.log('获取到的订单ID:', orderId)
    
    if (!orderId) {
      console.error('订单ID为空')
      wx.showToast({
        title: '订单ID获取失败',
        icon: 'none'
      })
      return
    }
    
    const order = this.data.orderList.find(o => o.id === orderId)
    console.log('找到的订单信息:', order)
    
    if (!order) {
      wx.showToast({
        title: '订单信息不存在',
        icon: 'none'
      })
      return
    }
    
    // 暂时跳转到首页，因为没有roomId信息
    console.log('跳转到首页')
    wx.switchTab({
      url: '/pages/room-home/room-home'
    })
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.loadOrders(true)
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 2000)
  },

  // 上拉加载更多
  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMoreOrders()
    }
  },

  // 加载更多订单
  loadMoreOrders: function () {
    this.setData({
      loading: true,
      currentPage: this.data.currentPage + 1
    })
    
    setTimeout(() => {
      this.setData({
        loading: false,
        hasMore: false
      })
    }, 1500)
  },

  // 跳转到首页
  goToHome: function () {
    wx.switchTab({
      url: '/pages/room-home/room-home'
    })
  },

  // 包间开门
  openRoom: function (e) {
    console.log('==== 包间开门按钮被点击 ====', e)
    
    const orderId = e.currentTarget.dataset.id
    console.log('获取到的订单ID:', orderId)
    
    if (!orderId) {
      console.error('订单ID为空')
      wx.showToast({
        title: '订单ID获取失败',
        icon: 'none'
      })
      return
    }
    
    console.log('当前订单列表:', this.data.orderList)
    console.log('当前过滤订单列表:', this.data.filteredOrderList)
    
    const order = this.data.orderList.find(o => o.id == orderId)
    console.log('找到的订单信息:', order)
    
    if (!order) {
      console.error('在orderList中未找到订单:', orderId)
      wx.showToast({
        title: '订单信息不存在',
        icon: 'none'
      })
      return
    }
    
    // 检查开门时间是否允许
    if (!order.canOpenDoor) {
      console.error('当前时间不在允许开门的时间范围内')
      wx.showToast({
        title: '当前时间不可开门',
        icon: 'none'
      })
      return
    }

    // 获取roomId并映射到doorId
    const roomId = order.roomId
    if (!roomId || roomId === 0) {
      console.error('订单中没有roomId信息')
      wx.showToast({
        title: '包间信息缺失',
        icon: 'none'
      })
      return
    }
    
    const doorId = this.data.roomToDoorMap[roomId]
    if (!doorId) {
      console.error('未找到对应的门ID，roomId:', roomId)
      wx.showToast({
        title: '未配置该包间的门',
        icon: 'none'
      })
      return
    }
    
    console.log('映射结果 - roomId:', roomId, 'doorId:', doorId)
    
    console.log('显示开门确认对话框')
    wx.showModal({
      title: '确认开门',
      content: `确定要打开${order.roomName}的门吗？`,
      success: (res) => {
        console.log('用户选择结果:', res)
        if (res.confirm) {
          this.processOpenDoor(doorId, order.roomName)
        }
      }
    })
  },

  // 处理开门请求
  processOpenDoor: async function (doorId, roomName) {
    try {
      wx.showLoading({
        title: '发送开门指令中...'
      })
      
      console.log('开始发送开门指令，doorId:', doorId)
      
      const result = await app.callContainer({
        path: '/api/v1/rooms/doors',
        method: 'POST',
        data: {
          door_id: doorId
        }
      })
      
      console.log('开门指令发送成功:', result)
      
      wx.hideLoading()
      
      wx.showToast({
        title: `已发送${roomName}开门指令`,
        icon: 'success'
      })
      
    } catch (error) {
      console.error('开门指令发送失败:', error)
      wx.hideLoading()
      
      wx.showToast({
        title: '开门失败，请稍后重试',
        icon: 'none'
      })
    }
  }
})