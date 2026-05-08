// 云函数 - 管理员确认/拒绝订单
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

async function getUserByOpenid(openid) {
  const userRes = await db.collection('users').where({ openid }).get()
  return userRes.data[0] || null
}

async function getOrderCreditHistory(orderId) {
  const historyRes = await db.collection('credits_history').where({
    orderId,
    type: 'add'
  }).get()

  return historyRes.data[0] || null
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { orderId: eventOrderId, action, routeParams } = event
  const orderId = eventOrderId || (routeParams && routeParams.orderId)

  if (!orderId) {
    return { code: -1, message: '订单ID不能为空' }
  }

  try {
    const adminRes = await db.collection('users').where({
      openid,
      role: 'admin'
    }).get()

    if (adminRes.data.length === 0) {
      return { code: -1, message: '无权限操作' }
    }

    const orderRes = await db.collection('orders').doc(orderId).get()
    if (!orderRes.data) {
      return { code: -1, message: '订单不存在' }
    }

    const order = orderRes.data

    if (action === 'confirm') {
      if (order.status !== 'pending') {
        return { code: -1, message: '订单已处理' }
      }

      const lockRes = await db.collection('orders').where({
        _id: orderId,
        status: 'pending'
      }).update({
        data: {
          status: 'processing',
          updatedAt: db.serverDate()
        }
      })

      if (lockRes.stats.updated === 0) {
        return { code: -1, message: '订单状态已变更，请刷新后重试' }
      }

      let user = null
      let creditsAdded = false
      let creditHistoryId = ''

      try {
        const existingCreditHistory = await getOrderCreditHistory(orderId)
        if (existingCreditHistory) {
          await db.collection('orders').doc(orderId).update({
            data: {
              status: 'confirmed',
              confirmedAt: order.confirmedAt || db.serverDate(),
              confirmedBy: order.confirmedBy || openid,
              updatedAt: db.serverDate(),
              creditsIssuedAt: order.creditsIssuedAt || existingCreditHistory.createdAt || db.serverDate()
            }
          })

          return {
            code: 0,
            message: '订单已确认，课时已发放',
            data: { newBalance: existingCreditHistory.balance }
          }
        }

        user = await getUserByOpenid(order.openid)
        if (!user) {
          throw new Error('用户不存在')
        }

        await db.collection('users').doc(user._id).update({
          data: {
            balance: _.inc(order.credits),
            updatedAt: db.serverDate()
          }
        })
        creditsAdded = true

        const newBalance = (user.balance || 0) + order.credits
        const creditHistoryRes = await db.collection('credits_history').add({
          data: {
            userId: user._id,
            openid: order.openid,
            type: 'add',
            amount: order.credits,
            balance: newBalance,
            title: '购买课时包',
            orderId,
            orderNo: order.orderNo,
            reason: order.packageName,
            createdAt: db.serverDate()
          }
        })
        creditHistoryId = creditHistoryRes._id

        await db.collection('orders').doc(orderId).update({
          data: {
            status: 'confirmed',
            confirmedAt: db.serverDate(),
            confirmedBy: openid,
            updatedAt: db.serverDate(),
            creditsIssuedAt: db.serverDate()
          }
        })

        return {
          code: 0,
          message: '订单已确认，课时已发放',
          data: { newBalance }
        }
      } catch (confirmErr) {
        if (creditHistoryId) {
          try {
            await db.collection('credits_history').doc(creditHistoryId).remove()
          } catch (historyRollbackErr) {
            console.error('回滚课时记录失败:', historyRollbackErr)
          }
        }

        if (creditsAdded && user) {
          try {
            await db.collection('users').doc(user._id).update({
              data: {
                balance: _.inc(-order.credits),
                updatedAt: db.serverDate()
              }
            })
          } catch (balanceRollbackErr) {
            console.error('回滚课时余额失败:', balanceRollbackErr)
          }
        }

        await db.collection('orders').doc(orderId).update({
          data: {
            status: 'pending',
            updatedAt: db.serverDate()
          }
        })

        throw confirmErr
      }
    }

    if (action === 'reject') {
      if (order.status !== 'pending') {
        return { code: -1, message: '订单已处理' }
      }

      const rejectRes = await db.collection('orders').where({
        _id: orderId,
        status: 'pending'
      }).update({
        data: {
          status: 'rejected',
          rejectedAt: db.serverDate(),
          rejectedBy: openid,
          updatedAt: db.serverDate()
        }
      })

      if (rejectRes.stats.updated === 0) {
        return { code: -1, message: '订单状态已变更，请刷新后重试' }
      }

      return {
        code: 0,
        message: '订单已拒绝'
      }
    }

    return { code: -1, message: '无效操作' }
  } catch (err) {
    console.error('处理订单失败:', err)
    return { code: -1, message: err.message }
  }
}
