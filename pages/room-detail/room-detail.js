// pages/room-detail/room-detail.js
const app = getApp()
const { roomApi, storeApi } = require('../../utils/api.js')
const { checkLoginAndRedirect } = require('../../utils/auth.js')

Page({
  data: {
    roomId: null,
    roomInfo: {},
    storeInfo: {},
    currentImageIndex: 0,
    showImageViewer: false,
    loading: false
  },

  onLoad: function (options) {
    console.log('room-detail页面开始加载，参数:', options)
    // 检查登录状态，如果未登录则跳转到登录页面
    if (!checkLoginAndRedirect()) {
      return
    }
    const roomId = options.id
    if (roomId) {
      console.log('接收到房间ID:', roomId)
      this.setData({
        roomId: parseInt(roomId)
      })
      this.loadRoomDetail(roomId)
      this.loadStoreInfo()
    } else {
      console.warn('未接收到房间ID参数')
    }
  },

  // 加载店面信息
  loadStoreInfo: async function () {
    try {
      const result = await storeApi.getStoreInfo()
      
      const storeInfo = {
        name: result.name || '星汇棋牌室',
        address: result.address || '',
        phone: result.phone || '',
        businessHours: result.business_hours || '24小时营业',
        rating: result.rating || 5.0,
        image: result.image_url || '',
        features: result.features || []
      }
      
      this.setData({ storeInfo })
      
    } catch (error) {
      console.error('获取店面信息失败:', error)
    }
  },

  // 加载包间详情
  loadRoomDetail: async function (roomId) {
    try {
      this.setData({ loading: true })
      
      const result = await roomApi.getRoomDetail(roomId)
      
      // 处理后端数据为前端所需格式
      const roomInfo = {
        id: result.id,
        name: result.name || '',
        capacity: result.capacity || '',
        price: result.price || 0,
        unit: result.unit || '小时',
        discount: result.discount || null,
        currentPrice: result.current_price || result.price || 0,
        images: result.images || [],
        features: result.features || [],
        facilities: result.facilities || [],
        description: result.description || '',
        bookingRules: result.booking_rules || [],
        rating: result.rating || 5.0,
        reviewCount: result.review_count || 0,
        available: result.is_available !== false
      }
      
      this.setData({
        roomInfo: roomInfo,
        loading: false
      })
      
      // 设置页面标题
      wx.setNavigationBarTitle({
        title: roomInfo.name
      })
      
    } catch (error) {
      console.error('获取房间详情失败:', error)
      this.setData({ loading: false })
      wx.showToast({
        title: '获取房间信息失败',
        icon: 'none'
      })
    }
  },

  // 图片轮播变化
  onImageChange: function (e) {
    this.setData({
      currentImageIndex: e.detail.current
    })
  },

  // 预览图片
  previewImage: function (e) {
    const index = e.currentTarget.dataset.index || 0
    const { images } = this.data.roomInfo
    
    wx.previewImage({
      current: images[index],
      urls: images
    })
  },

  // 立即预订
  bookNow: function () {
    const { roomId, roomInfo } = this.data
    
    if (!roomInfo.available) {
      wx.showToast({
        title: '该包间暂不可用',
        icon: 'none'
      })
      return
    }
    
    wx.navigateTo({
      url: `/pages/room-booking/room-booking?id=${roomId}`
    })
  },

  // 联系店家
  contactStore: function () {
    const phone = this.data.storeInfo.phone
    if (!phone) {
      wx.showToast({
        title: '暂无联系电话',
        icon: 'none'
      })
      return
    }
    
    wx.makePhoneCall({
      phoneNumber: phone,
      fail: (err) => {
        console.error('拨打电话失败:', err)
        wx.showToast({
          title: '拨打电话失败',
          icon: 'none'
        })
      }
    })
  },

  // 导航到店
  navigateToStore: function () {
    const { storeInfo } = this.data
    
    if (!storeInfo.address) {
      wx.showToast({
        title: '暂无地址信息',
        icon: 'none'
      })
      return
    }
    
    wx.openLocation({
      latitude: storeInfo.latitude || 39.9042,  // 默认坐标
      longitude: storeInfo.longitude || 116.4074,
      name: storeInfo.name,
      address: storeInfo.address,
      scale: 18,
      fail: (err) => {
        console.error('导航失败:', err)
        wx.showToast({
          title: '导航失败，请稍后重试',
          icon: 'none'
        })
      }
    })
  },

  // 分享
  onShareAppMessage: function () {
    const { roomInfo } = this.data
    return {
      title: `${roomInfo.name} - ${roomInfo.storeName}`,
      path: `/pages/room-detail/room-detail?id=${roomInfo.id}`,
      imageUrl: roomInfo.images[0]
    }
  }
})