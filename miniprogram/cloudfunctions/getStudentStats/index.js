const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 获取当前用户的 balance
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    const balance = userRes.data.length > 0 ? (userRes.data[0].balance || 0) : 0

    // 统计本月上课数（status='completed'）
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    const monthlyBookingsRes = await db.collection('bookings').where({
      openid: openid,
      status: 'completed',
      createTime: _.gte(monthStart).and(_.lt(monthEnd))
    }).count()

    const monthlyClasses = monthlyBookingsRes.total

    // 统计总课时消耗（type='consume'）
    const consumeRes = await db.collection('credits_history').where({
      openid: openid,
      type: 'consume'
    }).get()

    let totalConsumed = 0
    consumeRes.data.forEach(item => {
      totalConsumed += Math.abs(item.amount || 0)
    })

    // 统计总课程数（所有已完成的预约）
    const totalClassesRes = await db.collection('bookings').where({
      openid: openid,
      status: 'completed'
    }).count()

    const totalClasses = totalClassesRes.total

    return {
      code: 0,
      data: {
        balance,
        monthlyClasses,
        totalConsumed,
        totalClasses
      }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
