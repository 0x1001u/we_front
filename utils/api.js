// utils/api.js
const app = getApp()

/**
 * 统一的API调用方法
 * @param {Object} options - 请求选项
 * @param {string} options.path - API路径
 * @param {string} options.method - 请求方法，默认GET
 * @param {Object} options.data - 请求数据
 * @param {Object} options.header - 请求头
 * @returns {Promise} 返回Promise对象
 */
const request = async (options) => {
  try {
    console.log(`[API] 请求开始: ${options.method || 'GET'} ${options.path}`)
    console.log(`[API] 请求数据:`, options.data || {})
    
    const result = await app.callContainer({
      path: options.path,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        ...options.header
      }
    })
    
    console.log(`[API] 请求成功: ${options.path}`, result)
    return result
    
  } catch (error) {
    console.error(`[API] 请求失败: ${options.path}`, error)
    throw error
  }
}

/**
 * 店面相关API
 */
const storeApi = {
  // 获取店面信息
  getStoreInfo: () => request({ path: '/api/v1/rooms/store' })
}

/**
 * 包间相关API
 */
const roomApi = {
  // 获取包间列表
  getRoomList: (page = 1, size = 20) => request({ 
    path: `/api/v1/rooms?page=${page}&size=${size}` 
  }),
  
  // 获取包间详情
  getRoomDetail: (roomId) => request({ 
    path: `/api/v1/rooms/${roomId}` 
  }),
  
  // 获取包间可用时间
  getRoomAvailability: (roomId, date) => request({ 
    path: `/api/v1/rooms/${roomId}/availability?date=${date}` 
  }),
  
  // 搜索包间
  searchRooms: (keyword, page = 1, size = 20) => request({ 
    path: `/api/v1/rooms/search?keyword=${keyword}&page=${page}&size=${size}` 
  }),
  
  // 获取推荐包间
  getRecommendedRooms: (limit = 6) => request({ 
    path: `/api/v1/rooms/recommended?limit=${limit}` 
  })
}

/**
 * 预订相关API
 */
const bookingApi = {
  // 创建预订
  createBooking: (bookingData) => request({
    path: '/api/v1/bookings',
    method: 'POST',
    data: bookingData
  }),
  
  // 获取我的预订列表
  getMyBookings: (page = 1, size = 20, status = null) => {
    let path = `/api/v1/bookings/me?page=${page}&size=${size}`
    if (status) {
      path += `&status=${status}`
    }
    return request({ path })
  },
  
  // 获取预订详情
  getBookingDetail: (bookingId) => request({ 
    path: `/api/v1/bookings/${bookingId}` 
  }),
  
  // 取消预订
  cancelBooking: (bookingId) => request({
    path: `/api/v1/bookings/${bookingId}/cancel`,
    method: 'PUT'
  }),
  
  // 获取预订统计
  getBookingStatistics: () => request({ 
    path: '/api/v1/bookings/me/statistics' 
  })
}

/**
 * 评价相关API
 */
const reviewApi = {
  // 创建评价
  createReview: (reviewData) => request({
    path: '/api/v1/reviews',
    method: 'POST',
    data: reviewData
  }),
  
  // 获取评价列表
  getReviews: (page = 1, size = 20, roomId = null) => {
    let path = `/api/v1/reviews?page=${page}&size=${size}`
    if (roomId) {
      path += `&room_id=${roomId}`
    }
    return request({ path })
  }
}

/**
 * 用户相关API
 */
const userApi = {
  // 获取用户信息
  getUserInfo: () => request({ path: '/api/v1/users/me' }),
  
  // 更新用户信息
  updateUserInfo: (userData) => request({
    path: '/api/v1/users/me',
    method: 'PUT',
    data: userData
  })
}

module.exports = {
  request,
  storeApi,
  roomApi,
  bookingApi,
  reviewApi,
  userApi
}