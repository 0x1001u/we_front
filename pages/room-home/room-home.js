// pages/room-home/room-home.js
const app = getApp()
const { storeApi, roomApi } = require('../../utils/api.js')
const { checkLoginAndRedirect } = require('../../utils/auth.js')

Page({
  data: {
    // 轮播图数据
    banners: [
      {
        id: 1,
        image: 'https://7869-xinghui-5gu72dh42d4467d9-1371472549.tcb.qcloud.la/banner3.png?sign=fa7814dc9d66869e499e8caaaed630b4&t=1756796733?w=800&h=400&fit=crop',
        title: '豪华包间特惠'
      },
      {
        id: 2, 
        image: 'https://7869-xinghui-5gu72dh42d4467d9-1371472549.tcb.qcloud.la/banner2.png?sign=a104b7503b0cb82292e47cb1c341cfb7&t=1756796695?w=800&h=400&fit=crop',
        title: '新店开业大酬宾'
      },
      {
        id: 3,
        image: 'https://7869-xinghui-5gu72dh42d4467d9-1371472549.tcb.qcloud.la/banner3.png?sign=fa7814dc9d66869e499e8caaaed630b4&t=1756796733?w=800&h=400&fit=crop',
        title: '会员专享福利'
      }
    ],
    
    // 店面信息 - 将从后端获取
    storeInfo: {},
    
    // 包间列表 - 将从后端获取
    roomList: [],
    
    // 当前轮播图索引
    currentBannerIndex: 0,
    loading: false,
    storeLoading: false,
    roomsLoading: false
  },

  onLoad: function () {
    console.log('棋牌室首页加载')
    this.loadStoreInfo()
    this.loadRoomData()
  },

  onShow: function () {
    // 页面显示时刷新数据
    this.loadStoreInfo()
    this.loadRoomData()
  },

  // 加载店面信息
  loadStoreInfo: async function () {
    try {
      this.setData({ storeLoading: true })
      
      const result = await storeApi.getStoreInfo()
      
      // 处理后端数据为前端所需格式
      const storeInfo = {
        name: result.name || '星汇棋牌室',
        address: result.address || '',
        phone: result.phone || '',
        businessHours: result.business_hours || '24小时营业',
        rating: result.rating || 5.0,
        image: result.image_url || 'https://7869-xinghui-5gu72dh42d4467d9-1371472549.tcb.qcloud.la/logo.png?sign=6d60705a773e6720c3c3c795e8b39e69&t=1756788349?w=400&h=300&fit=crop',
        distance: '', // 这个需要根据用户位置计算
        features: result.features || []
      }
      
      this.setData({
        storeInfo: storeInfo,
        storeLoading: false
      })
      
    } catch (error) {
      console.error('获取店面信息失败:', error)
      this.setData({ storeLoading: false })
      wx.showToast({
        title: '获取店面信息失败',
        icon: 'none'
      })
    }
  },

  // 加载包间数据
  loadRoomData: async function () {
    try {
      this.setData({
        roomsLoading: true,
        loading: true
      })
      
      const result = await roomApi.getRoomList(1, 20)
      console.log('后端返回的包间数据:', JSON.stringify(result, null, 2))
      
      // 处理后端数据为前端所需格式 - 参考room-detail.js的逻辑
      const roomList = result.rooms ? result.rooms.map(room => ({
        id: room.id,
        name: room.name || '',
        capacity: room.capacity || '',
        price: room.price || 0,
        unit: room.unit || '小时',
        image: room.images && room.images.length > 0 ? room.images[0] : 'https://images.unsplash.com/photo-1606092195730-5d7b9af1efc5?w=300&h=200&fit=crop',
        features: room.features || [],
        available: room.is_available !== false,
        discount: room.discount || null,
        currentPrice: room.current_price || room.price || 0
      })) : []
      
      // 诊断日志：检查每个包间的折扣和价格数据
      console.log('处理后的包间列表:', roomList)
      roomList.forEach((room, index) => {
        console.log(`包间 ${index + 1}:`, {
          name: room.name,
          price: room.price,
          discount: room.discount,
          currentPrice: room.currentPrice,
          hasDiscount: room.discount !== null
        })
      })
      
      this.setData({
        roomList: roomList,
        roomsLoading: false,
        loading: false
      })
      
    } catch (error) {
      console.error('获取包间列表失败:', error)
      this.setData({
        roomsLoading: false,
        loading: false
      })
      wx.showToast({
        title: '获取包间信息失败',
        icon: 'none'
      })
    }
  },

  // 轮播图变化事件
  onBannerChange: function (e) {
    this.setData({
      currentBannerIndex: e.detail.current
    })
  },

  // 点击轮播图
  onBannerTap: function (e) {
    const index = e.currentTarget.dataset.index
    const banner = this.data.banners[index]
    
    wx.showToast({
      title: banner.title,
      icon: 'none'
    })
  },

  // 导航到店
  navigateToStore: function () {
    const { storeInfo } = this.data
    
    wx.openLocation({
      latitude: 21.964039,  // 示例坐标
      longitude: 108.644327,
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

  // 拨打电话
  callStore: function () {
    wx.makePhoneCall({
      phoneNumber: this.data.storeInfo.phone,
      fail: (err) => {
        console.error('拨打电话失败:', err)
        wx.showToast({
          title: '拨打电话失败',
          icon: 'none'
        })
      }
    })
  },

  // 查看包间详情
  viewRoomDetail: function (e) {
    const roomId = e.currentTarget.dataset.id
    
    wx.navigateTo({
      url: `/pages/room-detail/room-detail?id=${roomId}`
    })
  },

  // 预订包间
  bookRoom: function (e) {
    const roomId = e.currentTarget.dataset.id
    const room = this.data.roomList.find(r => r.id === roomId)
    
    if (!room.available) {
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

  // 下拉刷新
  onPullDownRefresh: function () {
    this.loadRoomData()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 2000)
  }
})