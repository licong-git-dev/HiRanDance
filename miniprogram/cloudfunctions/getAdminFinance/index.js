const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户角色必须是 admin
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]
    if (user.role !== 'admin') {
      return { code: -1, message: '无权限访问，仅管理员可用' }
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

    // 统计总收入（所有 confirmed 订单）
    let totalIncome = 0
    const totalConfirmedCount = (await db.collection('orders').where({ status: 'confirmed' }).count()).total
    const batchSize = 100

    for (let i = 0; i < totalConfirmedCount; i += batchSize) {
      const batchRes = await db.collection('orders').where({
        status: 'confirmed'
      }).skip(i).limit(batchSize).get()

      batchRes.data.forEach(order => {
        totalIncome += order.price || 0
      })
    }

    // 统计时段内收入
    let periodIncome = 0
    const periodConfirmedCount = (await db.collection('orders').where({
      status: 'confirmed',
      createdAt: _.gte(periodStart)
    }).count()).total

    for (let i = 0; i < periodConfirmedCount; i += batchSize) {
      const batchRes = await db.collection('orders').where({
        status: 'confirmed',
        createdAt: _.gte(periodStart)
      }).skip(i).limit(batchSize).get()

      batchRes.data.forEach(order => {
        periodIncome += order.price || 0
      })
    }

    // 统计各状态订单数
    const pendingCount = (await db.collection('orders').where({ status: 'pending' }).count()).total
    const confirmedCount = (await db.collection('orders').where({ status: 'confirmed' }).count()).total
    const cancelledCount = (await db.collection('orders').where({ status: 'cancelled' }).count()).total
    const refundedCount = (await db.collection('orders').where({ status: 'refunded' }).count()).total

    const orderStats = {
      pending: pendingCount,
      confirmed: confirmedCount,
      cancelled: cancelledCount,
      refunded: refundedCount
    }

    // 获取课时消耗趋势（最近的 credits_history 记录）
    const creditsRes = await db.collection('credits_history').where({
      type: 'consume',
      createdAt: _.gte(periodStart)
    }).orderBy('createdAt', 'desc').limit(100).get()

    // 获取最近交易记录
    const recentTransactionsRes = await db.collection('orders')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get()

    const recentTransactions = recentTransactionsRes.data.map(order => ({
      orderId: order._id,
      userId: order.openid,
      userName: order.userName || '未知用户',
      amount: order.price || 0,
      status: order.status,
      createdAt: order.createdAt,
      description: order.packageName || order.description || '订单交易',
      type: 'membership'
    }))

    return {
      code: 0,
      data: {
        totalIncome,
        periodIncome,
        orderStats,
        creditsTrend: creditsRes.data,
        recentTransactions
      }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
