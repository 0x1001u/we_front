// pages/room-booking/room-booking.js
const app = getApp()
const { checkLoginAndRedirect } = require('../../utils/auth.js')
const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : '0' + n
}

Page({
  data: {
    roomId: null,
    
    // 包间信息
    roomInfo: {},
    
    // 预订信息
    bookingData: {
      date: '',
      startTime: '',
      endTime: '',
      duration: 0, // 默认0小时，等待用户选择
      crossDay: false, // 是否跨天
      contactName: ''
    },
    
    // 时间选择相关（参考booking.js）
    timeselectindex: 0, // 日期选择索引值
    timeDayArr: [], // 时间展示日期：月.日
    timeWeekArr: [], // 时间展示：星期
    timeHourArr: [], // 当前选中日期的24小时时间段状态
    
    // 48小时时间网格相关（一次显示所有时间段）
    timeHour48Arr: [], // 48小时时间段状态（包含当日和次日）
    
    // 价格计算
    pricing: {
      basePrice: 0,
      totalHours: 0,
      subtotal: 0,
      discount: 0,
      finalPrice: 0
    },
    
    // 联系人信息
    userInfo: null,
    loading: false,
    submitting: false,

    // 预订相关信息（保存后端返回的订单号）
    bookingResult: null
  },

  onReady: function () {
    console.log('=== 页面准备完成调试信息 ===')
    console.log('当前价格数据:', this.data.pricing)
    console.log('预订数据:', this.data.bookingData)
    console.log('房间信息:', this.data.roomInfo)
    console.log('折扣检查:', {
      discount: this.data.pricing.discount,
      discountType: typeof this.data.pricing.discount,
      isGreaterThanZero: this.data.pricing.discount > 0,
      subtotal: this.data.pricing.subtotal,
      finalPrice: this.data.pricing.finalPrice
    })
    console.log('WXML条件渲染检查:')
    console.log('  pricing.discount > 0:', this.data.pricing.discount > 0)
    console.log('  pricing.subtotal存在:', !!this.data.pricing.subtotal)
    console.log('  pricing.finalPrice存在:', !!this.data.pricing.finalPrice)
    console.log('  用户是否已选择时间段:', !!(this.data.bookingData.startTime && this.data.bookingData.endTime))
    console.log('=== 调试信息结束 ===')
    
    // 调用WXML数据绑定调试函数
    this.debugWXMLDataBinding()
  },

  onLoad: function (options) {
    console.log('=== 包间预订页面加载 ===')
    console.log('页面参数:', options)
    console.log('当前pricing对象:', this.data.pricing)
    
    // 检查登录状态，如果未登录则跳转到登录页面
    if (!checkLoginAndRedirect()) {
      return
    }
    
    if (options.id) {
      this.setData({
        roomId: options.id
      })
      this.loadRoomInfo(options.id)
    }
    
    this.initBookingData()
    this.loadUserInfo()
    console.log('=== 页面加载完成 ===')
  },
  
  onShow: function () {
    console.log('包间预订页面显示')
    // 检查登录状态，如果未登录则跳转到登录页面
    if (!checkLoginAndRedirect()) {
      return
    }
    this.loadUserInfo()
  },

  // 初始化预订数据（参考booking.js的loadingtime方法）
  initBookingData: function () {
    this.loadingtime()
  },
  
  // 加载时间数据（直接显示三天时间网格）
  loadingtime: function () {
    var that = this
    var date = new Date() // 获取当前时间
    var year = date.getFullYear() // 获取当前年份
    var month = date.getMonth() + 1 // 获取当前月份
    var day = date.getDate() // 获取当前日期
    
    var atimestring1 = [year, month, day].map(formatNumber).join('-')
    console.log('当前日期:', atimestring1)
    
    this.setData({
      'bookingData.date': atimestring1
    })
    
    // 直接加载三天的时间段数据
    this.loadThreeDaysTimeSlots()
  },
  
  // 获取当前时间多少天后的日期和对应星期（参考booking.js）
  getDates: function (days, todate) {
    var dateArry = []
    for (var i = 0; i < days; i++) {
      var dateObj = this.dateLater(todate, i)
      dateArry.push(dateObj)
    }
    return dateArry
  },
  
  // 传入时间后几天（参考booking.js）
  dateLater: function (dates, later) {
    let dateObj = {}
    let show_day = new Array('周日', '周一', '周二', '周三', '周四', '周五', '周六')
    let date = new Date(dates)
    date.setDate(date.getDate() + later)
    let day = date.getDay()
    
    dateObj.year = date.getFullYear()
    dateObj.month = ((date.getMonth() + 1) < 10 ? ("0" + (date.getMonth() + 1)) : date.getMonth() + 1)
    dateObj.day = (date.getDate() < 10 ? ("0" + date.getDate()) : date.getDate())
    dateObj.week = show_day[day]
    dateObj.fullDate = `${dateObj.year}-${dateObj.month}-${dateObj.day}`
    
    return dateObj
  },

  // 加载包间信息
  loadRoomInfo: async function (roomId) {
    try {
      this.setData({ loading: true })
      
      console.log('开始获取包间详情:', roomId)
      const result = await app.callContainer({
        path: `/api/v1/rooms/${roomId}`,
        method: 'GET'
      })
      
      console.log('包间详情获取成功:', result)
      
      // 处理后端数据为前端所需格式
      const roomInfo = {
        id: result.id,
        name: result.name || '',
        image: result.images && result.images.length > 0 ? result.images[0] : 'https://7869-xinghui-5gu72dh42d4467d9-1371472549.tcb.qcloud.la/banner3.png?sign=fa7814dc9d66869e499e8caaaed630b4&t=1756796733?w=400&h=300&fit=crop',
        capacity: result.capacity || '',
        price: result.price || 0,
        currentPrice: result.current_price || result.price || 0,
        unit: result.unit || '小时',
        features: result.features || [],
        discount: result.discount || null,
        description: result.description || '',
        facilities: result.facilities || [],
        bookingRules: result.booking_rules || []
      }
      
      console.log('处理后的包间信息:', roomInfo)
      console.log('折扣字段值:', roomInfo.discount, '类型:', typeof roomInfo.discount)
      
      this.setData({
        roomInfo: roomInfo,
        loading: false
      })
      
      this.calculatePricing()
      
    } catch (error) {
      console.error('获取包间详情失败:', error)
      this.setData({ loading: false })
      wx.showToast({
        title: '获取包间信息失败',
        icon: 'none'
      })
    }
  },
  
  // 加载三天的时间段数据
  loadThreeDaysTimeSlots: async function () {
    if (!this.data.roomId) {
      console.warn('缺少roomId，无法加载时间段数据')
      // 生成三天默认时间段
      this.generateDefaultThreeDaysTimeSlots()
      return
    }
    
    try {
      const baseDate = this.data.bookingData.date
      const dates = this.getDates(3, baseDate)
      
      console.log('加载三天时间段 - 日期:', dates.map(d => d.fullDate))
      
      // 同时加载三天的数据
      const promises = dates.map(dateInfo => 
        app.callContainer({
          path: '/api/v1/rooms/availability',
          method: 'GET',
          data: {
            room_id: this.data.roomId,
            start_date: dateInfo.fullDate,
            days: 1
          }
        })
      )
      
      const results = await Promise.all(promises)
      
      // 处理三天的时间段数据
      this.processThreeDaysTimeSlots(results.map(r => r.availability_hours || []))
      
    } catch (error) {
      console.error('获取时间段数据失败:', error)
      // 降级到默认时间段
      this.generateDefaultThreeDaysTimeSlots()
    }
  },
  
  // 处理三天的时间段数据
  processThreeDaysTimeSlots: function (threeDaysHours) {
    const timeHour72Arr = [] // 72小时（3天 x 24小时）
    
    console.log('处理三天时间段数据:', threeDaysHours)
    
    // 处理三天的数据
    for (let dayIndex = 0; dayIndex < 3; dayIndex++) {
      const dayHours = threeDaysHours[dayIndex] || []
      
      for (let hour = 0; hour < 24; hour++) {
        const timeStr = `${hour.toString().padStart(2, '0')}:00`
        const hourData = dayHours.find(h => h.hour === timeStr)
        
        let status
        if (hourData && hourData.is_occupied) {
          status = 0 // 已占用
        } else {
          status = 1 // 可开始
        }
        
        timeHour72Arr.push(status)
      }
    }
    
    console.log('处理后的三天时间段状态:', timeHour72Arr)
    
    // 保持兼容性，为原有的timeHour48Arr赋值前两天的数据
    const timeHour48Arr = timeHour72Arr.slice(0, 48)
    
    this.setData({
      timeHour48Arr: timeHour48Arr,
      timeHour72Arr: timeHour72Arr // 存储完整的三天数据
    })
    
    // 更新显示
    this.updateTimeHourDisplay()
  },
  
  // 生成三天默认时间段
  generateDefaultThreeDaysTimeSlots: function () {
    const timeHour72Arr = []
    
    // 生成三天的默认状态（所有时间点都可开始）
    for (let hour = 0; hour < 72; hour++) {
      timeHour72Arr.push(1) // 所有时间点都可开始
    }
    
    console.log('默认三天时间段状态:', timeHour72Arr)
    
    // 保持兼容性
    const timeHour48Arr = timeHour72Arr.slice(0, 48)
    
    this.setData({
      timeHour48Arr: timeHour48Arr,
      timeHour72Arr: timeHour72Arr
    })
    
    // 更新显示
    this.updateTimeHourDisplay()
  },
  loadTimeSlots: async function (dayIndex) {
    if (!this.data.roomId) {
      console.warn('缺少roomId，无法加载时间段数据')
      // 生成48小时默认时间段
      this.generateDefault48HourTimeSlots()
      return
    }
    
    try {
      // 获取当前选中的日期和次日（使用最新的bookingData.date）
      const baseDate = this.data.bookingData.date
      const dates = this.getDates(3, baseDate)
      const currentDate = dates[dayIndex]?.fullDate || baseDate
      
      // 计算次日日期
      const nextDateObj = new Date(currentDate)
      nextDateObj.setDate(nextDateObj.getDate() + 1)
      const nextDate = this.formatDate(nextDateObj)
      
      console.log('加载48小时时间段 - 当日:', currentDate, '次日:', nextDate)
      
      // 同时加载两天的数据
      const [currentDayResult, nextDayResult] = await Promise.all([
        app.callContainer({
          path: '/api/v1/rooms/availability',
          method: 'GET',
          data: {
            room_id: this.data.roomId,
            start_date: currentDate,
            days: 1
          }
        }),
        app.callContainer({
          path: '/api/v1/rooms/availability',
          method: 'GET',
          data: {
            room_id: this.data.roomId,
            start_date: nextDate,
            days: 1
          }
        })
      ])
      
      console.log('当日时间段数据:', currentDayResult.availability_hours)
      console.log('次日时间段数据:', nextDayResult.availability_hours)
      
      // 处理48小时时间段数据
      this.process48HourTimeSlots(
        currentDayResult.availability_hours || [], 
        nextDayResult.availability_hours || []
      )
      
    } catch (error) {
      console.error('获取时间段数据失败:', error)
      // 降级到默认时间段
      this.generateDefault48HourTimeSlots()
    }
  },
  
  // 处理48小时时间段数据（支持24小时连续营业，显示两天的时间段）
  process48HourTimeSlots: function (currentDayHours, nextDayHours) {
    const timeHour48Arr = []
    
    console.log('处理48小时时间段 - 当日:', currentDayHours, '次日:', nextDayHours)
    
    // 处理当日的24小时（0-23点）
    for (let hour = 0; hour < 24; hour++) {
      const timeStr = `${hour.toString().padStart(2, '0')}:00`
      const hourData = currentDayHours.find(h => h.hour === timeStr)
      
      let status
      if (hourData && hourData.is_occupied) {
        status = 0 // 已占用
      } else {
        status = 1 // 可开始
      }
      
      timeHour48Arr.push(status)
    }
    
    // 处理次日的24小时（24-47点，对应次日0-23点）
    for (let hour = 0; hour < 24; hour++) {
      const timeStr = `${hour.toString().padStart(2, '0')}:00`
      const hourData = nextDayHours.find(h => h.hour === timeStr)
      
      let status
      if (hourData && hourData.is_occupied) {
        status = 0 // 已占用
      } else {
        status = 1 // 可开始
      }
      
      timeHour48Arr.push(status)
    }
    
    // 特别确保21-23点为可用状态（支持24小时跨天预订）
    for (let hour = 21; hour <= 23; hour++) {
      const timeStr = `${hour.toString().padStart(2, '0')}:00`
      const hourData = currentDayHours.find(h => h.hour === timeStr)
      if (!hourData || !hourData.is_occupied) {
        timeHour48Arr[hour] = 1 // 强制设为可用
      }
    }
    
    console.log('处理后的48小时时间段状态:', timeHour48Arr)
    console.log('21-23点状态:', timeHour48Arr[21], timeHour48Arr[22], timeHour48Arr[23])
    
    // 同时保持兼容性，为原有的timeHourArr赋值当日的数据
    const timeHourArr = timeHour48Arr.slice(0, 24)
    
    this.setData({
      timeHour48Arr: timeHour48Arr,
      timeHourArr: timeHourArr
    })
    
    // 更新显示
    this.updateTimeHourDisplay()
  },
  
  // 更新时间段显示状态（显示三天的时间网格）
  updateTimeHourDisplay: function () {
    const { timeHour72Arr, timeHour48Arr } = this.data
    
    // 优先使用三天数据，如果没有则使用两天数据
    const timeDataArr = timeHour72Arr || timeHour48Arr
    const maxHours = timeDataArr ? timeDataArr.length : 48
    
    // 如果没有时间数据，使用原有24小时数据
    if (!timeDataArr || timeDataArr.length === 0) {
      console.log('没有时间数据，使用原有24小时显示')
      this.updateLegacy24HourDisplay()
      return
    }
    
    // 生成三天的时间段显示数据
    const threeDaysTimeSlots = []
    
    // 获取三天的日期信息
    const baseDate = this.data.bookingData.date
    const dates = this.getDates(3, baseDate)
    const displayDays = Math.min(3, Math.ceil(maxHours / 24)) // 根据数据量确定显示天数
    
    for (let dayIndex = 0; dayIndex < displayDays; dayIndex++) {
      const currentDateInfo = dates[dayIndex]
      const dayTimeSlots = []
      
      // 为每天生成24小时的时间段
      for (let hour = 0; hour < 24; hour++) {
        const globalHour = dayIndex * 24 + hour
        
        // 检查是否超过数据范围
        if (globalHour >= maxHours) break
        
        const status = timeDataArr[globalHour] || 0
        
        // 检查是否为选中的时间段
        const isSelected = this.isTimeSelected(globalHour)
        
        // 简化时间显示：01, 09, 23
        const hourDisplay = hour.toString().padStart(2, '0')
        
        dayTimeSlots.push({
          time: hourDisplay,
          hour: hour,
          globalHour: globalHour,
          dayIndex: dayIndex,
          status: status, // 0=已占用，1=可开始
          available: status > 0,
          selected: isSelected,
          canStart: status === 1
        })
      }
      
      // 添加当天的完整信息
      threeDaysTimeSlots.push({
        dateInfo: {
          date: currentDateInfo.fullDate,
          displayDate: `${currentDateInfo.month}.${currentDateInfo.day}`,
          weekday: currentDateInfo.week
        },
        timeSlots: dayTimeSlots
      })
    }
    
    console.log(`更新三天时间段显示数据，总计${threeDaysTimeSlots.length}天`)
    
    this.setData({
      threeDaysTimeSlots: threeDaysTimeSlots
    })
  },
  
  // 兼容原有24小时显示逻辑
  updateLegacy24HourDisplay: function () {
    // 生成时间段显示数据
    const timeSlots = []
    for (let hour = 0; hour < 24; hour++) {
      const timeStr = `${hour.toString().padStart(2, '0')}:00`
      const status = this.data.timeHourArr[hour] || 0
      
      // 检查是否为选中的时间段
      const isSelected = this.isTimeSelected(hour)
      
      timeSlots.push({
        time: timeStr,
        hour: hour,
        globalHour: hour,
        status: status, // 0=已占用，1=可开始
        available: status > 0,
        selected: isSelected,
        canStart: status === 1,
        isNextDay: false
      })
    }
    
    console.log('更新后的时间段显示数据:', timeSlots.slice(20, 24)) // 只显示20-23点的数据
    
    this.setData({
      availableTimeSlots: timeSlots
    })
  },
  
  // 检查时间是否被选中（支持48小时全局索引和跨天情况）
  isTimeSelected: function (globalHour) {
    const { bookingData, selectedTimeSlots, selectedGlobalHours } = this.data
    if (!bookingData.startTime || !bookingData.endTime) {
      return false
    }
    
    // 如果传入的是字符串（兼容旧版本），转换为数字
    let hour
    if (typeof globalHour === 'string') {
      hour = parseInt(globalHour.split(':')[0])
    } else {
      hour = globalHour
    }
    
    // 优先使用全局索引精确匹配（防止跨天混淆）
    if (selectedGlobalHours && selectedGlobalHours.length > 0) {
      const isSelected = selectedGlobalHours.includes(hour)
      console.log(`精确匹配 - 全局索引: ${hour}, 是否选中: ${isSelected}, 选中列表:`, selectedGlobalHours)
      return isSelected
    }
    
    // 如果没有全局索引信息，使用原有的时间段匹配逻辑（兼容性）
    if (selectedTimeSlots && selectedTimeSlots.length > 0) {
      const actualHour = hour % 24
      const timeStr = `${actualHour.toString().padStart(2, '0')}:00`
      const isInSelectedSlots = selectedTimeSlots.includes(timeStr)
      console.log(`时间段匹配 - 全局索引: ${hour}, 实际小时: ${actualHour}, 时间: ${timeStr}, 是否选中: ${isInSelectedSlots}`)
      return isInSelectedSlots
    }
    
    return false
  },
  
  // 生成48小时默认时间段（支持24小时连续营业）
  generateDefault48HourTimeSlots: function () {
    const timeHour48Arr = []
    
    // 生成48小时的默认状态（0-47点）
    // 当日和次日都可以开始4小时预订
    for (let hour = 0; hour < 48; hour++) {
      timeHour48Arr.push(1) // 所有时间点都可开始
    }
    
    // 特别确保21-23点为可用状态（当日和次日）
    timeHour48Arr[21] = 1
    timeHour48Arr[22] = 1
    timeHour48Arr[23] = 1
    timeHour48Arr[45] = 1 // 次日21点
    timeHour48Arr[46] = 1 // 次日22点
    timeHour48Arr[47] = 1 // 次日23点
    
    // 保持兼容性，为原有的timeHourArr赋值当日的数据
    const timeHourArr = timeHour48Arr.slice(0, 24)
    
    console.log('默认48小时时间段状态:', timeHour48Arr)
    console.log('默认21-23点状态:', timeHour48Arr[21], timeHour48Arr[22], timeHour48Arr[23])
    
    this.setData({
      timeHour48Arr: timeHour48Arr,
      timeHourArr: timeHourArr
    })
    
    // 更新显示
    this.updateTimeHourDisplay()
  },

  // 选中时间（参考booking.js的selectTime方法）
  selectTime: function (e) {
    let that = this
    var index = e.currentTarget.dataset.index
    that.setData({
      timeselectindex: index
    })
    that.setroomlistHour(index)
    this.clearSelection()
  },
  
  // 设置房间时间段（参考booking.js的setroomlistHour方法，支持24小时连续营业）
  setroomlistHour: function (aindex) {
    // aindex代表选的第几天，从0开始
    var that = this
    console.log('选择第', aindex, '天')
    
    // 获取对应日期
    const dates = this.getDates(3, this.data.bookingData.date)
    const selectedDate = dates[aindex]
    
    if (selectedDate) {
      // 先更新选中的日期
      that.setData({
        'bookingData.date': selectedDate.fullDate
      }, () => {
        // 在日期更新完成后再加载该日期的时间段数据
        console.log('切换到日期:', selectedDate.fullDate, '开始加载时间段数据')
        this.loadTimeSlots(aindex)
      })
    }
    
    // 清空之前的选择，因为切换了日期
    this.clearSelection()
  },
  
  // 清除选择
  clearSelection: function () {
    this.setData({
      'bookingData.startTime': '',
      'bookingData.endTime': '',
      'bookingData.startDate': '', // 清除开始日期
      'bookingData.endDate': '', // 清除结束日期
      'bookingData.duration': 0,
      'bookingData.crossDay': false,
      selectedTimeSlots: [],
      selectedGlobalHours: [], // 清除全局索引信息
      bookingStartGlobalHour: null // 清除起始全局索引
    }, () => {
      this.updateTimeHourDisplay()
      this.calculatePricing()
    })
  },

  // 加载用户信息
  loadUserInfo: function () {
    const userInfo = app.globalData.userInfo
    if (userInfo) {
      this.setData({
        userInfo
      })
    }
  },
  

  // 时间段点击事件（支持48小时跨天连续营业，参考booking.js逻辑）
  onTimeSlotTap: function (e) {
    const dataset = e.currentTarget.dataset
    const hourIndex = dataset.index // 显示的小时（0-23）
    const globalHour = dataset.globalhour || hourIndex // 在48小时中的全局索引
    
    // 从48小时数组中获取状态
    const hourStatus = this.data.timeHour48Arr ? this.data.timeHour48Arr[globalHour] : this.data.timeHourArr[hourIndex]
    
    console.log('点击时间段，显示索引:', hourIndex, '全局索引:', globalHour, '状态:', hourStatus)
    
    // 检查时间段状态：0=已占用，1=可开始
    // 简化状态判断，支持48小时跨天营业，只检查是否被占用
    if (hourStatus === 0) {
      wx.showToast({
        title: '该时间已被占用',
        icon: 'none'
      })
      return
    }
    
    // 对21-23点特别确保其可以被点击（支持48小时跨天营业）
    if (hourIndex >= 21 && hourIndex <= 23) {
      console.log(`点击了${hourIndex}点（全局${globalHour}），支持48小时跨天预订`)
    }
    
    // 计算开始和结束时间（支持48小时跨天）
    const startTime = `${hourIndex.toString().padStart(2, '0')}:00`
    let endGlobalHour = globalHour + 4
    let endHour, endTime, crossDay = false
    
    // 计算实际的开始和结束日期时间
    let startDate = this.data.bookingData.date
    let endDate = this.data.bookingData.date
    
    // 如果结束时间跨天，需要特殊处理
    if (endGlobalHour >= 24) {
      if (endGlobalHour >= 48) {
        // 跨越两天，不允许
        wx.showToast({
          title: '预订时间不能跨越两天',
          icon: 'none'
        })
        return
      }
      
      endHour = endGlobalHour - 24 // 次日的小时
      endTime = `${endHour.toString().padStart(2, '0')}:00`
      crossDay = true
      
      // 计算结束日期（次日）
      const startDateObj = new Date(startDate)
      startDateObj.setDate(startDateObj.getDate() + 1)
      endDate = this.formatDate(startDateObj)
      
      console.log('检测到跨天情况:', startTime, '(当日)', '到', endTime, '(次日)')
    } else if (endGlobalHour > hourIndex && globalHour < 24) {
      // 当日内的预订
      endHour = endGlobalHour
      endTime = `${endHour.toString().padStart(2, '0')}:00`
    } else {
      endHour = endGlobalHour % 24
      endTime = `${endHour.toString().padStart(2, '0')}:00`
      crossDay = endGlobalHour >= 24
      
      if (crossDay) {
        // 计算结束日期（次日）
        const startDateObj = new Date(startDate)
        startDateObj.setDate(startDateObj.getDate() + 1)
        endDate = this.formatDate(startDateObj)
      }
    }
    
    // 检查连续4小时是否都可用（考虑48小时情况）
    let allAvailable = true
    for (let i = 0; i < 4; i++) {
      const checkGlobalHour = globalHour + i
      if (checkGlobalHour >= 48) {
        // 跨越两天，不允许
        allAvailable = false
        break
      }
      
      const status = this.data.timeHour48Arr ? this.data.timeHour48Arr[checkGlobalHour] : this.data.timeHourArr[checkGlobalHour % 24]
      if (status === 0) {
        allAvailable = false
        break
      }
    }
    
    if (!allAvailable) {
      wx.showToast({
        title: '无法保证连续4小时空闲',
        icon: 'none'
      })
      return
    }
    
    // 生成选中的时间段数组（支持48小时跨天，记录全局索引）
    const selectedTimeSlots = []
    const selectedGlobalHours = [] // 记录全局索引用于精确选中判断
    
    console.log('选中的时间段（显示）:', selectedTimeSlots)
    console.log('选中的全局索引:', selectedGlobalHours)
    
    // 设置选中的时间段（包含完整的日期时间信息）
    this.setData({
      'bookingData.startTime': startTime,
      'bookingData.endTime': endTime,
      'bookingData.startDate': startDate, // 开始日期
      'bookingData.endDate': endDate, // 结束日期（跨天时不同）
      'bookingData.duration': 4,
      'bookingData.crossDay': crossDay, // 标记是否跨天
      selectedTimeSlots: selectedTimeSlots,
      selectedGlobalHours: selectedGlobalHours, // 保存全局索引用于精确选中判断
      bookingStartGlobalHour: globalHour // 保存起始的全局索引
    }, () => {
      this.calculatePricing()
      // 高亮显示选中的时间段
      this.updateTimeHourDisplay()
    })
    
    console.log('选择时间段:', startTime, '-', endTime, crossDay ? '(跨天)' : '')
  },
  onTimeSlotTap: function (e) {
    const dataset = e.currentTarget.dataset
    const hourIndex = dataset.index || dataset.hour // 显示的小时（0-23）
    const globalHour = dataset.globalhour || dataset.globalHour // 在72小时中的全局索引
    const dayIndex = dataset.dayindex || Math.floor(globalHour / 24) // 第几天
    
    // 从72小时数组中获取状态（兼容原有48小时数组）
    const timeDataArr = this.data.timeHour72Arr || this.data.timeHour48Arr
    const maxHours = timeDataArr ? timeDataArr.length : 48
    const hourStatus = timeDataArr ? timeDataArr[globalHour] : this.data.timeHourArr[hourIndex]
    
    console.log('点击时间段，显示索引:', hourIndex, '全局索引:', globalHour, '天数:', dayIndex, '状态:', hourStatus)
    
    // 检查时间段状态：0=已占用，1=可开始
    if (hourStatus === 0) {
      wx.showToast({
        title: '该时间已被占用',
        icon: 'none'
      })
      return
    }
    
    // 检查连续4小时是否都可用（考虑三天情况）
    let allAvailable = true
    for (let i = 0; i < 4; i++) {
      const checkGlobalHour = globalHour + i
      if (checkGlobalHour >= maxHours) { // 超过数据范围
        allAvailable = false
        break
      }
      
      const status = timeDataArr ? timeDataArr[checkGlobalHour] : this.data.timeHourArr[checkGlobalHour % 24]
      if (status === 0) {
        allAvailable = false
        break
      }
    }
    
    if (!allAvailable) {
      wx.showToast({
        title: '无法保证连续4小时空闲',
        icon: 'none'
      })
      return
    }
    
    // 计算开始和结束时间（支持三天跨天）
    const startGlobalHour = globalHour
    const endGlobalHour = globalHour + 4
    
    // 获取日期信息
    const dates = this.getDates(3, this.data.bookingData.date)
    
    // 计算开始日期和时间
    const startDayIndex = Math.floor(startGlobalHour / 24)
    const startHour = startGlobalHour % 24
    const startDate = dates[startDayIndex].fullDate
    const startTime = `${startHour.toString().padStart(2, '0')}:00`
    
    // 计算结束日期和时间
    const endDayIndex = Math.floor(endGlobalHour / 24)
    const endHour = endGlobalHour % 24
    let endDate, endTime, crossDay = false
    
    const displayDays = Math.ceil(maxHours / 24) // 根据数据量计算显示天数
    
    if (endDayIndex >= displayDays) {
      // 超过数据范围不允许
      wx.showToast({
        title: `预订时间不能超过${displayDays}天`,
        icon: 'none'
      })
      return
    }
    
    endDate = dates[endDayIndex].fullDate
    endTime = `${endHour.toString().padStart(2, '0')}:00`
    crossDay = (endDayIndex > startDayIndex)
    
    console.log('选中时间段:')
    console.log('开始:', startDate, startTime, '(天', startDayIndex, ')')
    console.log('结束:', endDate, endTime, '(天', endDayIndex, ')')
    console.log('跨天:', crossDay)
    
    // 生成选中的时间段数组（支持三天跨天，记录全局索引）
    const selectedTimeSlots = []
    const selectedGlobalHours = [] // 记录全局索引用于精确选中判断
    
    for (let i = 0; i < 4; i++) {
      const slotGlobalHour = globalHour + i
      const slotHour = slotGlobalHour % 24
      const slotTime = `${slotHour.toString().padStart(2, '0')}:00`
      selectedTimeSlots.push(slotTime)
      selectedGlobalHours.push(slotGlobalHour)
    }
    
    console.log('选中的时间段（显示）:', selectedTimeSlots)
    console.log('选中的全局索引:', selectedGlobalHours)
    
    // 设置选中的时间段（包含完整的日期时间信息）
    console.log('=== 设置选中的时间段 ===')
    console.log('startTime:', startTime)
    console.log('endTime:', endTime)
    console.log('duration:', 4)
    console.log('crossDay:', crossDay)
    
    this.setData({
      'bookingData.startTime': startTime,
      'bookingData.endTime': endTime,
      'bookingData.startDate': startDate, // 开始日期
      'bookingData.endDate': endDate, // 结束日期（跨天时不同）
      'bookingData.duration': 4,
      'bookingData.crossDay': crossDay, // 标记是否跨天
      selectedTimeSlots: selectedTimeSlots,
      selectedGlobalHours: selectedGlobalHours, // 保存全局索引用于精确选中判断
      bookingStartGlobalHour: globalHour // 保存起始的全局索引
    }, () => {
      console.log('=== 时间段设置完成，开始计算价格 ===')
      console.log('设置后的bookingData:', this.data.bookingData)
      this.calculatePricing()
      // 高亮显示选中的时间段
      this.updateTimeHourDisplay()
    })
    
    console.log('选择时间段:', startTime, '-', endTime, crossDay ? '(跨天)' : '')
  },

  // 计算价格
  calculatePricing: function () {
    const { roomInfo, bookingData } = this.data
    const duration = bookingData.duration || 0
    const hasSelectedTime = !!(bookingData.startTime && bookingData.endTime)
    
    console.log('=== 价格计算调试信息 ===')
    console.log('房间信息:', roomInfo)
    console.log('预订数据:', bookingData)
    console.log('预订时长:', duration)
    console.log('用户是否已选择时间段:', hasSelectedTime)
    console.log('房间当前价格:', roomInfo.currentPrice)
    console.log('房间原价:', roomInfo.price)
    console.log('房间折扣信息:', roomInfo.discount)
    
    // 只有在用户选择了时间段且房间信息加载完成时才计算价格
    if (!hasSelectedTime || !roomInfo.currentPrice || duration === 0) {
      console.log('用户未选择时间段或房间信息未加载完成，设置默认值')
      this.setData({
        pricing: {
          basePrice: roomInfo.currentPrice || roomInfo.price || 0,
          totalHours: 0,
          subtotal: 0,
          discount: 0,
          finalPrice: 0
        }
      }, () => {
        console.log('默认价格设置完成:', this.data.pricing)
      })
      return
    }
    
    // 使用当前价格（已经考虑了折扣）计算总价
    const currentPrice = roomInfo.currentPrice || roomInfo.price || 0
    const finalPrice = currentPrice * duration
    
    // 计算原价和优惠金额（用于显示）
    const originalPrice = roomInfo.price || 0
    const subtotal = originalPrice * duration
    // 根据当前价格和原价的差异计算折扣，而不是依赖roomInfo.discount字段
    const hasDiscount = roomInfo.currentPrice < roomInfo.price
    const discount = hasDiscount ? subtotal - finalPrice : 0
    
    // 添加调试信息
    console.log('=== 折扣计算调试 ===')
    console.log('roomInfo.currentPrice:', roomInfo.currentPrice, '类型:', typeof roomInfo.currentPrice)
    console.log('roomInfo.price:', roomInfo.price, '类型:', typeof roomInfo.price)
    console.log('hasDiscount (currentPrice < price):', hasDiscount)
    console.log('subtotal:', subtotal, '类型:', typeof subtotal)
    console.log('finalPrice:', finalPrice, '类型:', typeof finalPrice)
    console.log('计算出的discount:', discount, '类型:', typeof discount)
    console.log('discount > 0:', discount > 0)
    console.log('subtotal > 0:', subtotal > 0)
    console.log('=== 折扣计算调试结束 ===')
    
    console.log('计算价格 - 当前价格:', currentPrice)
    console.log('计算价格 - 原价:', originalPrice)
    console.log('计算价格 - 小计:', subtotal)
    console.log('计算价格 - 折扣金额:', discount)
    console.log('计算价格 - 最终价格:', finalPrice)
    
    const pricingData = {
      basePrice: currentPrice,
      originalBasePrice: originalPrice,
      totalHours: duration,
      subtotal: subtotal,
      discount: discount,
      finalPrice: finalPrice
    }
    
    // 添加调试信息检查totalHours
    console.log('=== totalHours 调试信息 ===')
    console.log('duration:', duration, '类型:', typeof duration)
    console.log('pricingData.totalHours:', pricingData.totalHours, '类型:', typeof pricingData.totalHours)
    console.log('pricingData.totalHours > 0:', pricingData.totalHours > 0)
    console.log('=== totalHours 调试信息结束 ===')
    
    console.log('=== 价格数据设置调试 ===')
    console.log('准备设置的价格数据:', pricingData)
    console.log('关键数值检查:')
    console.log('  当前价格:', currentPrice)
    console.log('  原价:', originalPrice)
    console.log('  时长:', duration)
    console.log('  小计:', subtotal)
    console.log('  折扣金额:', discount)
    console.log('  最终价格:', finalPrice)
    console.log('WXML条件检查:')
    console.log('  discount > 0:', discount > 0)
    console.log('  pricing.discount > 0:', pricingData.discount > 0)
    console.log('  是否有折扣:', hasDiscount)
    console.log('  当前价格 < 原价:', currentPrice < originalPrice)
    
    this.setData({
      pricing: pricingData
    }, () => {
      console.log('=== 价格数据设置完成 ===')
      console.log('设置后的价格数据:', this.data.pricing)
      console.log('设置后 - 折扣检查:', {
        discount: this.data.pricing.discount,
        discountType: typeof this.data.pricing.discount,
        isGreaterThanZero: this.data.pricing.discount > 0,
        discountValue: this.data.pricing.discount,
        subtotal: this.data.pricing.subtotal,
        finalPrice: this.data.pricing.finalPrice
      })
      
      // 添加延迟检查，确认数据确实被渲染
      setTimeout(() => {
        console.log('=== 延迟检查价格数据 ===')
        console.log('当前页面数据:', this.data.pricing)
        console.log('延迟检查 - 折扣条件:', this.data.pricing.discount > 0)
        console.log('延迟检查 - WXML渲染条件检查:', {
          'pricing.discount > 0': this.data.pricing.discount > 0,
          'pricing.subtotal': this.data.pricing.subtotal,
          'pricing.finalPrice': this.data.pricing.finalPrice,
          'pricing.subtotal.toFixed(2)': this.data.pricing.subtotal ? this.data.pricing.subtotal.toFixed(2) : 'undefined',
          'pricing.discount.toFixed(2)': this.data.pricing.discount ? this.data.pricing.discount.toFixed(2) : 'undefined',
          'pricing.finalPrice.toFixed(2)': this.data.pricing.finalPrice ? this.data.pricing.finalPrice.toFixed(2) : 'undefined'
        })
        
        // 调用WXML数据绑定调试函数
        this.debugWXMLDataBinding()
        
        // 强制更新视图，解决数据绑定问题
        this.forceUpdatePricingView()
      }, 100)
    })
  },

  // 调试函数：检查WXML数据绑定
  debugWXMLDataBinding: function() {
    console.log('=== WXML数据绑定调试 ===')
    console.log('pricing对象:', this.data.pricing)
    console.log('pricing.basePrice:', this.data.pricing.basePrice)
    console.log('pricing.totalHours:', this.data.pricing.totalHours)
    console.log('pricing.subtotal:', this.data.pricing.subtotal)
    console.log('pricing.discount:', this.data.pricing.discount)
    console.log('pricing.finalPrice:', this.data.pricing.finalPrice)
    
    // 检查WXML条件
    console.log('WXML条件检查:')
    console.log('  wx:if="{{pricing.discount > 0}}" =>', this.data.pricing.discount > 0)
    console.log('  pricing.subtotal.toFixed(2) =>', this.data.pricing.subtotal ? this.data.pricing.subtotal.toFixed(2) : 'undefined')
    console.log('  pricing.discount.toFixed(2) =>', this.data.pricing.discount ? this.data.pricing.discount.toFixed(2) : 'undefined')
    console.log('  pricing.finalPrice.toFixed(2) =>', this.data.pricing.finalPrice ? this.data.pricing.finalPrice.toFixed(2) : 'undefined')
    
    // 检查数据类型
    console.log('数据类型检查:')
    console.log('  typeof pricing.basePrice:', typeof this.data.pricing.basePrice)
    console.log('  typeof pricing.totalHours:', typeof this.data.pricing.totalHours)
    console.log('  typeof pricing.subtotal:', typeof this.data.pricing.subtotal)
    console.log('  typeof pricing.discount:', typeof this.data.pricing.discount)
    console.log('  typeof pricing.finalPrice:', typeof this.data.pricing.finalPrice)
    
    console.log('=== 调试结束 ===')
  },

  // 强制更新价格视图
  forceUpdatePricingView: function() {
    console.log('强制更新价格视图')
    // 创建一个新的pricing对象来强制触发视图更新
    const currentPricing = this.data.pricing
    const newPricing = {
      basePrice: currentPricing.basePrice,
      originalBasePrice: currentPricing.originalBasePrice,
      totalHours: currentPricing.totalHours,
      subtotal: currentPricing.subtotal,
      discount: currentPricing.discount,
      finalPrice: currentPricing.finalPrice
    }
    
    // 使用setData强制更新视图
    this.setData({
      pricing: newPricing
    }, () => {
      console.log('强制更新完成，新pricing数据:', this.data.pricing)
    })
  },

  // 输入框变化处理
  onInputChange: function (e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`bookingData.${field}`]: value
    })
  },

  // 表单验证
  validateForm: function () {
    const { bookingData } = this.data
    
    if (!bookingData.date) {
      wx.showToast({ title: '请选择预订日期', icon: 'none' })
      return false
    }
    
    if (!bookingData.startTime || !bookingData.endTime) {
      wx.showToast({ title: '请选择时间段', icon: 'none' })
      return false
    }
    
    if (bookingData.duration < 1) {
      wx.showToast({ title: '预订时长至少1小时', icon: 'none' })
      return false
    }
    
    return true
  },

  // 提交预订
  submitBooking: function () {
    if (!this.validateForm()) {
      return
    }
    
    const { roomInfo, bookingData, pricing } = this.data
    
    wx.showModal({
      title: '确认预订',
      content: `包间：${roomInfo.name}\n时间：${bookingData.date} ${bookingData.startTime}-${bookingData.endTime}\n总价：¥${pricing.finalPrice.toFixed(2)}`,
      success: (res) => {
        if (res.confirm) {
          this.processBooking()
        }
      }
    })
  },

  // 处理预订
  processBooking: async function () {
    try {
      this.setData({ submitting: true })
      
      const { roomId, roomInfo, bookingData, pricing } = this.data
      
      // 生成整点时间戳
      const startTimestamp = this.generateTimestamp(bookingData.startDate || bookingData.date, bookingData.startTime)
      const endTimestamp = this.generateTimestamp(bookingData.endDate || bookingData.startDate || bookingData.date, bookingData.endTime)
      
      console.log('生成的时间戳格式 - 开始时间:', startTimestamp, '结束时间:', endTimestamp)
      
      // 准备后端所需的数据格式（支持跨天时间，使用时间戳格式）
      const bookingRequest = {
        room_id: parseInt(roomId),
        booking_date: bookingData.startDate || bookingData.date, // 使用开始日期
        start_time: startTimestamp,
        end_time: endTimestamp,
        end_date: bookingData.crossDay ? (bookingData.endDate || bookingData.date) : null, // 跨天时提供结束日期
        duration: bookingData.duration,
        cross_day: bookingData.crossDay || false, // 明确标记是否跨天
        contact_name: (this.data.userInfo && this.data.userInfo.nickname) || '微信用户',
        contact_phone: (this.data.userInfo && this.data.userInfo.phone) || '13800138000',
        remark: ''
      }
      
      console.log('开始提交预订 - 请求数据详情:')
      console.log('roomId:', roomId, 'typeof:', typeof roomId)
      console.log('booking_date:', bookingData.startDate || bookingData.date)
      console.log('start_time (时间戳):', startTimestamp, 'typeof:', typeof startTimestamp)
      console.log('end_time (时间戳):', endTimestamp, 'typeof:', typeof endTimestamp)
      console.log('duration:', bookingData.duration, 'typeof:', typeof bookingData.duration)
      console.log('contact_name:', (this.data.userInfo && this.data.userInfo.nickname) || '微信用户')
      console.log('contact_phone:', (this.data.userInfo && this.data.userInfo.phone) || '13800138000')
      console.log('完整请求对象:', JSON.stringify(bookingRequest, null, 2))
      const result = await app.callContainer({
        path: '/api/v1/bookings',
        method: 'POST',
        data: bookingRequest
      })
      
      console.log('预订提交成功:', result)
      
      this.setData({ submitting: false })
      
      // 保存预订结果，包含订单号
      this.setData({
        bookingResult: result.data
      })

      wx.showToast({
        title: '预订成功',
        icon: 'success'
      })

      console.log('[DEBUG] 预订成功，保存的订单信息:', result.data)

      // 预订成功后自动调用支付
      setTimeout(() => {
        this.processPayment(result.id)
      }, 1500)
      
    } catch (error) {
      console.error('预订提交失败:', error)
      this.setData({ submitting: false })
      
      let errorMsg = '预订失败，请稍后重试'
      
      // 处理具体错误信息
      if (error.message && error.message.includes('时间冲突')) {
        errorMsg = '所选时间段不可用，请重新选择'
      } else if (error.message && error.message.includes('验证失败')) {
        errorMsg = '请检查填写信息是否正确'
      }
      
      wx.showToast({
        title: errorMsg,
        icon: 'none',
        duration: 3000
      })
    }
  },

  // 工具函数
  formatDate: function (date) {
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 生成整点时间戳（10位秒级时间戳）
  generateTimestamp: function (dateStr, timeStr) {
    // dateStr格式: "2025-08-25"
    // timeStr格式: "23:00"
    console.log('生成时间戳 - 输入参数:', '日期:', dateStr, '时间:', timeStr)
    
    const [year, month, day] = dateStr.split('-').map(Number)
    const [hour, minute] = timeStr.split(':').map(Number)
    
    console.log('解析后的参数:', '年:', year, '月:', month, '日:', day, '时:', hour, '分:', minute)
    
    // 创建Date对象
    const date = new Date(year, month - 1, day, hour, minute || 0, 0, 0)
    
    console.log('创建的Date对象:', date.toISOString(), '本地时间:', date.toLocaleString())
    
    // 返回10位时间戳（秒级）
    const timestamp = Math.floor(date.getTime() / 1000)
    console.log('生成的时间戳:', timestamp)
    
    return timestamp
  },

  formatDateDisplay: function (date) {
    const month = date.getMonth() + 1
    const day = date.getDate()
    const weekdays = ['日', '一', '二', '三', '四', '五', '六']
    const weekday = weekdays[date.getDay()]
    return `${month}月${day}日 周${weekday}`
  },

  // 时间戳转换为显示格式
  formatTimestamp: function (timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp * 1000) // 转换为毫秒
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  },

  // 时间戳转换为时间字符串 (HH:MM)
  formatTimestampToTime: function (timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp * 1000)
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  },

  // 处理支付
  processPayment: function (orderId) {
    wx.showModal({
      title: '确认支付',
      content: `订单金额：￥${this.data.pricing.finalPrice.toFixed(2)}`,
      success: (res) => {
        if (res.confirm) {
          this.callPaymentAPI(orderId)
        } else {
          // 用户取消支付，跳转到订单列表
          wx.switchTab({
            url: '/pages/room-order/room-order'
          })
        }
      }
    })
  },

  // 调用支付 API
  callPaymentAPI: async function (orderId) {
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
      
      // 生成订单号
      // 使用预订时保存的订单号
      const bookingResult = this.data.bookingResult
      let outTradeNo

      if (bookingResult && bookingResult.out_trade_no) {
        outTradeNo = bookingResult.out_trade_no
        console.log('[DEBUG] 使用预订时保存的订单号:', outTradeNo)
      } else {
        // 备用方案：重新生成（不应该发生）
        const timestamp = Date.now()
        const random = Math.floor(Math.random() * 10000)
        outTradeNo = `BOOKING${timestamp}${random}`
        console.log('[DEBUG] 警告：未找到保存的订单号，使用新生成的:', outTradeNo)
      }
      
      // 构建支付请求数据
      const { pricing } = this.data
      const paymentRequest = {
        openid: userInfo.openid,
        body: `棋牌室预订-${this.data.roomInfo.name}`,
        out_trade_no: outTradeNo,
        total_fee: Math.round(pricing.finalPrice * 100) // 转换为分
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
          success: (res) => {
            console.log('支付成功:', res)
            wx.showToast({
              title: '支付成功',
              icon: 'success'
            })
            
            // 支付成功后跳转到订单页面
            setTimeout(() => {
              wx.switchTab({
                url: '/pages/room-order/room-order'
              })
            }, 1500)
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
            
            // 支付失败也跳转到订单页面，用户可以重新支付
            setTimeout(() => {
              wx.switchTab({
                url: '/pages/room-order/room-order'
              })
            }, 2000)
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
      } else {
        // 其他错误也可以跳转到订单页面查看订单
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/room-order/room-order'
          })
        }, 2000)
      }
    }
  }
})