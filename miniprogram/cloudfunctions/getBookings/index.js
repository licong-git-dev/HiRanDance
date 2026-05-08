// 云函数 - 获取用户预约列表
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { status, page = 1, limit = 20 } = event

  try {
    let query = { openid: openid }

    // 状态筛选
    if (status) {
      query.status = status
    }

    const bookingsRes = await db.collection('bookings')
      .where(query)
      .orderBy('date', 'desc')
      .orderBy('startTime', 'desc')
      .skip((page - 1) * limit)
      .limit(limit)
      .get()

    const countRes = await db.collection('bookings').where(query).count()

    return {
      code: 0,
      data: {
        list: bookingsRes.data,
        total: countRes.total,
        page: page,
        hasMore: page * limit < countRes.total
      }
    }
  } catch (err) {
    console.error('获取预约列表失败:', err)
    return { code: -1, message: err.message }
  }
}
