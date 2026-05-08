// utils/util.js

/**
 * 格式化日期
 * @param {Date|string} date 日期对象或日期字符串
 * @param {string} format 格式化模板
 * @returns {string}
 */
const formatDate = (date, format = 'YYYY-MM-DD') => {
  if (!date) return ''

  const d = typeof date === 'string' ? new Date(date) : date

  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
}

/**
 * 格式化时间（用于显示时间范围）
 * @param {string} startTime 开始时间 HH:mm:ss
 * @param {string} endTime 结束时间 HH:mm:ss
 * @returns {string}
 */
const formatTimeRange = (startTime, endTime) => {
  const start = startTime ? startTime.substring(0, 5) : ''
  const end = endTime ? endTime.substring(0, 5) : ''
  return `${start} - ${end}`
}

/**
 * 获取星期几
 * @param {string} dateStr 日期字符串 YYYY-MM-DD
 * @returns {string}
 */
const getWeekDay = (dateStr) => {
  const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const date = new Date(dateStr)
  return weekDays[date.getDay()]
}

/**
 * 判断是否是今天
 * @param {string} dateStr 日期字符串 YYYY-MM-DD
 * @returns {boolean}
 */
const isToday = (dateStr) => {
  const today = formatDate(new Date(), 'YYYY-MM-DD')
  return dateStr === today
}

/**
 * 判断是否是明天
 * @param {string} dateStr 日期字符串 YYYY-MM-DD
 * @returns {boolean}
 */
const isTomorrow = (dateStr) => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return dateStr === formatDate(tomorrow, 'YYYY-MM-DD')
}

/**
 * 获取友好的日期显示
 * @param {string} dateStr 日期字符串 YYYY-MM-DD
 * @returns {string}
 */
const getFriendlyDate = (dateStr) => {
  if (isToday(dateStr)) return '今天'
  if (isTomorrow(dateStr)) return '明天'
  return `${dateStr.substring(5)} ${getWeekDay(dateStr)}`
}

/**
 * 分转元
 * @param {number} fen 分
 * @returns {string}
 */
const fenToYuan = (fen) => {
  return (fen / 100).toFixed(2)
}

/**
 * 课程分类映射
 */
const categoryMap = {
  youth: '少儿',
  adult: '成人',
  senior: '中老年'
}

/**
 * 难度映射
 */
const difficultyMap = {
  entry: '入门',
  intermediate: '进阶',
  advanced: '高阶'
}

/**
 * 预约状态映射
 */
const bookingStatusMap = {
  pending: { text: '待确认', color: 'yellow' },
  confirmed: { text: '已确认', color: 'green' },
  cancelled: { text: '已取消', color: 'gray' },
  completed: { text: '已完成', color: 'blue' },
  absent: { text: '缺席', color: 'red' }
}

/**
 * 显示加载提示
 * @param {string} title 提示文字
 */
const showLoading = (title = '加载中...') => {
  wx.showLoading({
    title,
    mask: true
  })
}

/**
 * 隐藏加载提示
 */
const hideLoading = () => {
  wx.hideLoading()
}

/**
 * 显示成功提示
 * @param {string} title 提示文字
 */
const showSuccess = (title) => {
  wx.showToast({
    title,
    icon: 'success',
    duration: 2000
  })
}

/**
 * 显示错误提示
 * @param {string} title 提示文字
 */
const showError = (title) => {
  wx.showToast({
    title,
    icon: 'none',
    duration: 2000
  })
}

/**
 * 显示确认弹窗
 * @param {object} options 配置项
 * @returns {Promise<boolean>}
 */
const showConfirm = (options) => {
  return new Promise((resolve) => {
    wx.showModal({
      title: options.title || '提示',
      content: options.content || '',
      confirmText: options.confirmText || '确定',
      cancelText: options.cancelText || '取消',
      confirmColor: '#ec4899',
      success: (res) => {
        resolve(res.confirm)
      }
    })
  })
}

module.exports = {
  formatDate,
  formatTimeRange,
  getWeekDay,
  isToday,
  isTomorrow,
  getFriendlyDate,
  fenToYuan,
  categoryMap,
  difficultyMap,
  bookingStatusMap,
  showLoading,
  hideLoading,
  showSuccess,
  showError,
  showConfirm
}
