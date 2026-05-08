const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户角色必须是 teacher 或 admin
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]
    if (user.role !== 'teacher' && user.role !== 'admin') {
      return { code: -1, message: '无权限访问' }
    }

    const { period = 'month' } = event

    // 计算时间范围
    const now = new Date()
    let periodStart

    switch (period) {
      case 'week':
        const dayOfWeek = now.getDay() || 7
        periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1)
        break
      case 'month':
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      case 'year':
        periodStart = new Date(now.getFullYear(), 0, 1)
        break
      default:
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
    }

    // 获取老师的所有课程安排
    const schedulesRes = await db.collection('schedules').where({
      teacherId: openid
    }).get()

    const scheduleIds = schedulesRes.data.map(s => s._id)

    // 获取所有已完成的预约（用于计算总收入）
    let totalIncome = 0
    let periodIncome = 0
    const records = []

    // 分批查询 bookings（每批最多20个scheduleId）
    const batchSize = 20
    for (let i = 0; i < scheduleIds.length; i += batchSize) {
      const batchIds = scheduleIds.slice(i, i + batchSize)

      const bookingsRes = await db.collection('bookings').where({
        scheduleId: _.in(batchIds),
        status: 'completed'
      }).orderBy('createTime', 'desc').get()

      bookingsRes.data.forEach(booking => {
        const income = booking.price || booking.amount || 0
        totalIncome += income

        const bookingTime = booking.createTime ? new Date(booking.createTime) : null

        if (bookingTime && bookingTime >= periodStart) {
          periodIncome += income
          records.push({
            bookingId: booking._id,
            studentId: booking.studentId || booking.openid,
            income: income,
            time: booking.createTime,
            courseName: booking.courseName || ''
          })
        }
      })
    }

    return {
      code: 0,
      data: {
        totalIncome,
        periodIncome,
        records
      }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
