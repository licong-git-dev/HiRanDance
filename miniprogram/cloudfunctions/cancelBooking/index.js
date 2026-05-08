// 云函数 - 取消预约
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

async function getRefundHistory(bookingId) {
  const refundRes = await db.collection('credits_history').where({
    bookingId,
    type: 'refund'
  }).get()

  return refundRes.data[0] || null
}

async function syncScheduleBookingCount(scheduleId) {
  if (!scheduleId) {
    return
  }

  try {
    const activeBookings = await db.collection('bookings').where({
      scheduleId,
      status: _.in(['pending', 'confirmed'])
    }).count()

    await db.collection('schedules').doc(scheduleId).update({
      data: {
        currentBookings: activeBookings.total,
        updatedAt: db.serverDate()
      }
    })
  } catch (err) {
    // 排课可能已删除，忽略
  }
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { bookingId: eventBookingId, routeParams } = event
  const bookingId = eventBookingId || (routeParams && routeParams.bookingId)

  if (!bookingId) {
    return { code: -1, message: '预约ID不能为空' }
  }

  let bookingStatusChanged = false
  let originalStatus = ''
  let refundProcessed = false
  let refundCredits = 0
  let user = null
  let booking = null

  try {
    const bookingRes = await db.collection('bookings').doc(bookingId).get()
    if (!bookingRes.data) {
      return { code: -1, message: '预约不存在' }
    }

    booking = bookingRes.data

    if (booking.openid !== openid) {
      return { code: -1, message: '无权操作此预约' }
    }

    if (booking.status === 'completed') {
      return { code: -1, message: '课程已完成，无法取消' }
    }

    refundCredits = booking.credits || 1
    user = await getUserByOpenid(openid)

    const refundHistory = await getRefundHistory(bookingId)
    if (booking.status === 'cancelled') {
      await syncScheduleBookingCount(booking.scheduleId)
      if (refundHistory) {
        return {
          code: 0,
          message: '预约已取消，请勿重复操作',
          data: {
            refundCredits,
            newBalance: refundHistory.balance
          }
        }
      }

      return { code: -1, message: '预约已取消，退款处理中或记录缺失，请联系管理员核对' }
    }

    if (booking.status !== 'cancelled') {
      const scheduleDate = new Date(booking.date + 'T' + booking.startTime)
      const now = new Date()
      const hoursUntilClass = (scheduleDate - now) / (1000 * 60 * 60)

      if (hoursUntilClass < 2) {
        return { code: -1, message: '课程即将开始，无法取消' }
      }

      originalStatus = booking.status
      const cancelRes = await db.collection('bookings').where({
        _id: bookingId,
        openid,
        status: _.in(['pending', 'confirmed'])
      }).update({
        data: {
          status: 'cancelled',
          cancelledAt: db.serverDate(),
          updatedAt: db.serverDate()
        }
      })

      if (cancelRes.stats.updated === 0) {
        const latestBookingRes = await db.collection('bookings').doc(bookingId).get()
        const latestBooking = latestBookingRes.data
        const latestRefundHistory = await getRefundHistory(bookingId)

        if (latestBooking && latestBooking.status === 'cancelled' && latestRefundHistory) {
          await syncScheduleBookingCount(latestBooking.scheduleId)
          return {
            code: 0,
            message: '预约已取消，请勿重复操作',
            data: {
              refundCredits: latestBooking.credits || 1,
              newBalance: latestRefundHistory.balance
            }
          }
        }

        return { code: -1, message: '预约状态已变更，请刷新后重试' }
      }

      bookingStatusChanged = true
      booking = {
        ...booking,
        status: 'cancelled'
      }
    }

    if (!user) {
      if (bookingStatusChanged) {
        await db.collection('bookings').doc(bookingId).update({
          data: {
            status: originalStatus,
            updatedAt: db.serverDate()
          }
        })
      }
      return { code: -1, message: '用户不存在，无法退还课时' }
    }

    let newBalance = user.balance || 0

    if (!refundHistory) {
      await db.collection('users').doc(user._id).update({
        data: {
          balance: _.inc(refundCredits),
          updatedAt: db.serverDate()
        }
      })
      refundProcessed = true
      newBalance = (user.balance || 0) + refundCredits

      try {
        await db.collection('credits_history').add({
          data: {
            userId: user._id,
            openid,
            type: 'refund',
            amount: refundCredits,
            balance: newBalance,
            title: '取消预约退还',
            reason: booking.courseTitle,
            bookingId,
            createdAt: db.serverDate()
          }
        })
      } catch (historyErr) {
        await db.collection('users').doc(user._id).update({
          data: {
            balance: _.inc(-refundCredits),
            updatedAt: db.serverDate()
          }
        })
        refundProcessed = false

        if (bookingStatusChanged) {
          await db.collection('bookings').doc(bookingId).update({
            data: {
              status: originalStatus,
              updatedAt: db.serverDate()
            }
          })
        }

        throw historyErr
      }
    } else {
      newBalance = refundHistory.balance
    }

    await syncScheduleBookingCount(booking.scheduleId)

    return {
      code: 0,
      message: '取消成功，课时已退还',
      data: {
        refundCredits,
        newBalance
      }
    }
  } catch (err) {
    if (refundProcessed && user) {
      try {
        const latestRefundHistory = await getRefundHistory(bookingId)
        if (!latestRefundHistory) {
          await db.collection('users').doc(user._id).update({
            data: {
              balance: _.inc(-refundCredits),
              updatedAt: db.serverDate()
            }
          })
        }
      } catch (rollbackErr) {
        console.error('回滚退款失败:', rollbackErr)
      }
    }

    if (bookingStatusChanged) {
      try {
        const latestRefundHistory = await getRefundHistory(bookingId)
        if (!latestRefundHistory) {
          await db.collection('bookings').doc(bookingId).update({
            data: {
              status: originalStatus,
              updatedAt: db.serverDate()
            }
          })
        }
      } catch (statusRollbackErr) {
        console.error('回滚预约状态失败:', statusRollbackErr)
      }
    }

    console.error('取消预约失败:', err)
    return { code: -1, message: err.message }
  }
}
