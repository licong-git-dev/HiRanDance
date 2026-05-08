// 云函数 - 创建待确认订单
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { packageId, packageName, credits, price, action, orderNo: requestOrderNo } = event

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]

    if (action === 'cancel') {
      if (!requestOrderNo) {
        return { code: -1, message: '订单号不能为空' }
      }

      const cancelRes = await db.collection('orders').where({
        openid,
        orderNo: requestOrderNo,
        status: 'pending'
      }).update({
        data: {
          status: 'cancelled',
          cancelledAt: db.serverDate(),
          updatedAt: db.serverDate()
        }
      })

      if (cancelRes.stats.updated === 0) {
        const existingOrderRes = await db.collection('orders').where({ openid, orderNo: requestOrderNo }).limit(1).get()
        if (existingOrderRes.data.length === 0) {
          return { code: -1, message: '订单不存在' }
        }

        const existingOrder = existingOrderRes.data[0]
        if (existingOrder.status === 'cancelled') {
          return { code: 0, message: '订单已取消' }
        }

        return { code: -1, message: '仅待确认订单可取消' }
      }

      return {
        code: 0,
        message: '订单已取消'
      }
    }

    // 安全校验：从数据库查询真实套餐信息
    let realPackage = null
    if (packageId) {
      try {
        const pkgRes = await db.collection('packages').doc(packageId).get()
        realPackage = pkgRes.data
      } catch (e) {
        // ID 查找失败，尝试按名称查找
        if (packageName) {
          const pkgByName = await db.collection('packages').where({
            name: packageName
          }).get()
          if (pkgByName.data.length > 0) {
            realPackage = pkgByName.data[0]
          }
        }
      }
    } else if (packageName) {
      const pkgByName = await db.collection('packages').where({
        name: packageName
      }).get()
      if (pkgByName.data.length > 0) {
        realPackage = pkgByName.data[0]
      }
    }

    // 套餐不存在时拒绝创建订单
    if (!realPackage) {
      return { code: -1, message: '套餐不存在或已下架' }
    }

    // 使用真实套餐数据
    const finalCredits = realPackage.credits
    const finalPrice = realPackage.price
    const finalName = realPackage.name

    // 生成订单号
    const orderNo = 'ORD' + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase()

    // 创建订单
    const order = {
      orderNo: orderNo,
      userId: user._id,
      openid: openid,
      userName: user.nickname || '未知用户',
      userPhone: user.phone || '',
      packageId: packageId || (realPackage ? realPackage._id : ''),
      packageName: finalName,
      credits: finalCredits,
      price: finalPrice,
      status: 'pending', // pending-待确认, confirmed-已确认, rejected-已拒绝, cancelled-已取消
      createdAt: db.serverDate(),
      updatedAt: db.serverDate()
    }

    const addRes = await db.collection('orders').add({
      data: order
    })

    return {
      code: 0,
      message: '订单创建成功',
      data: {
        orderId: addRes._id,
        orderNo: orderNo
      }
    }
  } catch (err) {
    console.error('创建订单失败:', err)
    return { code: -1, message: err.message }
  }
}
