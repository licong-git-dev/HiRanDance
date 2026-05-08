// 云函数 - 获取待确认订单列表（管理员）
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { status = 'pending', page = 1, limit = 20, action, orderNo } = event

  try {
    if (action === 'getDetail') {
      if (!orderNo) {
        return { code: -1, message: '订单号不能为空' }
      }

      const orderRes = await db.collection('orders').where({
        openid,
        orderNo
      }).limit(1).get()

      if (orderRes.data.length === 0) {
        return { code: -1, message: '订单不存在' }
      }

      return {
        code: 0,
        data: {
          order: orderRes.data[0]
        }
      }
    }

    // 验证管理员权限
    const adminRes = await db.collection('users').where({
      openid: openid,
      role: 'admin'
    }).get()

    if (adminRes.data.length === 0) {
      return { code: -1, message: '无权限操作' }
    }

    // 获取订单列表
    const ordersRes = await db.collection('orders')
      .where({
        status: status
      })
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * limit)
      .limit(limit)
      .get()

    const countRes = await db.collection('orders').where({ status: status }).count()

    return {
      code: 0,
      data: {
        list: ordersRes.data,
        total: countRes.total,
        page: page,
        hasMore: page * limit < countRes.total
      }
    }
  } catch (err) {
    console.error('获取订单列表失败:', err)
    return { code: -1, message: err.message }
  }
}
