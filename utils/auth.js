// utils/auth.js
const app = getApp()

/**
 * 检查登录状态，如果未登录则跳转到登录页面
 * @returns {boolean} 是否已登录
 */
function checkLoginAndRedirect() {
  console.log('[auth] 检查登录状态...')
  
  // 检查全局登录状态
  if (!app.globalData.isLoggedIn) {
    console.warn('[auth] 用户未登录，跳转到登录页面')
    wx.navigateTo({
      url: '/pages/login/login',
      fail: (err) => {
        console.error('[auth] 跳转到登录页面失败:', err)
        // 如果navigateTo失败，尝试使用redirectTo
        wx.redirectTo({
          url: '/pages/login/login'
        })
      }
    })
    return false
  }
  
  // 检查token是否存在
  const token = wx.getStorageSync('token')
  if (!token) {
    console.warn('[auth] Token不存在，跳转到登录页面')
    wx.navigateTo({
      url: '/pages/login/login',
      fail: (err) => {
        console.error('[auth] 跳转到登录页面失败:', err)
        wx.redirectTo({
          url: '/pages/login/login'
        })
      }
    })
    return false
  }
  
  console.log('[auth] 用户已登录')
  return true
}

/**
 * 验证token有效性
 * @returns {Promise<boolean>} token是否有效
 */
async function validateToken() {
  try {
    console.log('[auth] 验证token有效性...')
    const token = wx.getStorageSync('token')
    
    if (!token) {
      console.log('[auth] Token不存在')
      return false
    }
    
    const result = await app.callContainer({
      path: '/api/v1/users/me',
      method: 'GET',
      header: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    console.log('[auth] Token验证结果:', result.code === 0 ? '有效' : '无效')
    return result.code === 0
  } catch (error) {
    console.error('[auth] Token验证错误:', error)
    return false
  }
}

module.exports = {
  checkLoginAndRedirect,
  validateToken
}