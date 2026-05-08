// 云函数 - 创建预约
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

async function getActiveBooking(openid, scheduleId) {
  const bookingRes = await db.collection('bookings').where({
    openid,
    scheduleId,
    status: _.in(['pending', 'confirmed'])
  }).get()

  return bookingRes.data[0] || null
}

async function syncScheduleBookingCount(scheduleId) {
  if (!scheduleId) {
    return
  }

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
}

async function refundCredits(openid, credits) {
  await db.collection('users').where({ openid }).update({
    data: {
      balance: _.inc(credits),
      updatedAt: db.serverDate()
    }
  })
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { scheduleId, action } = event

  // 评价已完成的预约
  if (action === 'rate') {
    const { bookingId, rating, comment } = event
    if (!bookingId || !rating) {
      return { code: -1, message: '参数不完整' }
    }

    try {
      const bookingDoc = await db.collection('bookings').doc(bookingId).get()
      if (!bookingDoc.data) {
        return { code: -1, message: '预约不存在' }
      }
      if (bookingDoc.data.openid !== openid) {
        return { code: -1, message: '无权操作此预约' }
      }
      if (bookingDoc.data.status !== 'completed') {
        return { code: -1, message: '只能评价已完成的课程' }
      }

      await db.collection('bookings').doc(bookingId).update({
        data: {
          rating: rating,
          comment: comment || '',
          ratedAt: db.serverDate(),
          updatedAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '评价成功',
        data: { rating, comment }
      }
    } catch (err) {
      console.error('评价失败:', err)
      return { code: -1, message: err.message }
    }
  }

  if (!scheduleId) {
    return { code: -1, message: '请选择课程' }
  }

  let bookingId = ''
  let bookingLockId = ''
  let seatReserved = false
  let creditsDeducted = false
  let requiredCredits = 0

  try {
    const user = await getUserByOpenid(openid)
    if (!user) {
      return { code: -1, message: '请先登录' }
    }

    const scheduleRes = await db.collection('schedules').doc(scheduleId).get()
    if (!scheduleRes.data) {
      return { code: -1, message: '课程不存在' }
    }

    const schedule = scheduleRes.data
    const scheduleDateTime = new Date(schedule.date + 'T' + schedule.startTime + ':00')
    if (scheduleDateTime <= new Date()) {
      return { code: -1, message: '课程已开始或已过期，无法预约' }
    }

    const existingBooking = await getActiveBooking(openid, scheduleId)
    if (existingBooking) {
      return {
        code: -1,
        message: '您已预约过此课程',
        data: { bookingId: existingBooking._id }
      }
    }

    bookingLockId = `${openid}_${scheduleId}`
    try {
      await db.collection('booking_locks').add({
        data: {
          _id: bookingLockId,
          openid,
          scheduleId,
          createdAt: db.serverDate()
        }
      })
    } catch (lockErr) {
      return { code: -1, message: '预约处理中或已预约，请勿重复提交' }
    }

    requiredCredits = schedule.credits || 1
    const maxCapacity = schedule.maxCapacity || 20

    const deductRes = await db.collection('users').where({
      openid,
      balance: _.gte(requiredCredits)
    }).update({
      data: {
        balance: _.inc(-requiredCredits),
        updatedAt: db.serverDate()
      }
    })

    if (deductRes.stats.updated === 0) {
      await db.collection('booking_locks').doc(bookingLockId).remove()
      bookingLockId = ''
      return { code: -1, message: '课时余额不足，请先充值' }
    }

    creditsDeducted = true

    const duplicateAfterDeduct = await getActiveBooking(openid, scheduleId)
    if (duplicateAfterDeduct) {
      await refundCredits(openid, requiredCredits)
      creditsDeducted = false
      await db.collection('booking_locks').doc(bookingLockId).remove()
      bookingLockId = ''
      return {
        code: -1,
        message: '您已预约过此课程',
        data: { bookingId: duplicateAfterDeduct._id }
      }
    }

    const reserveSeatRes = await db.collection('schedules').where({
      _id: scheduleId,
      currentBookings: _.lt(maxCapacity)
    }).update({
      data: {
        currentBookings: _.inc(1),
        updatedAt: db.serverDate()
      }
    })

    if (reserveSeatRes.stats.updated === 0) {
      await refundCredits(openid, requiredCredits)
      creditsDeducted = false
      await db.collection('booking_locks').doc(bookingLockId).remove()
      bookingLockId = ''
      return { code: -1, message: '名额已满' }
    }

    seatReserved = true

    const booking = {
      scheduleId,
      userId: user._id,
      openid,
      userName: user.nickname,
      userPhone: user.phone || '',
      courseId: schedule.courseId,
      courseTitle: schedule.courseTitle,
      courseIcon: schedule.courseIcon || '💃',
      date: schedule.date,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      location: schedule.location,
      teacherName: schedule.teacherName,
      credits: requiredCredits,
      status: 'confirmed',
      checkedIn: false,
      createdAt: db.serverDate(),
      updatedAt: db.serverDate()
    }

    const addRes = await db.collection('bookings').add({
      data: booking
    })
    bookingId = addRes._id

    const newBalance = (user.balance || 0) - requiredCredits

    try {
      await db.collection('credits_history').add({
        data: {
          userId: user._id,
          openid,
          type: 'consume',
          amount: -requiredCredits,
          balance: newBalance,
          title: schedule.courseTitle,
          teacher: schedule.teacherName,
          scheduleId,
          bookingId,
          createdAt: db.serverDate()
        }
      })
    } catch (historyErr) {
      await db.collection('bookings').doc(bookingId).remove()
      await refundCredits(openid, requiredCredits)
      creditsDeducted = false
      await syncScheduleBookingCount(scheduleId)
      seatReserved = false
      throw historyErr
    }

    await syncScheduleBookingCount(scheduleId)
    await db.collection('booking_locks').doc(bookingLockId).remove()
    bookingLockId = ''
    seatReserved = false
    creditsDeducted = false

    return {
      code: 0,
      message: '预约成功',
      data: {
        bookingId,
        newBalance
      }
    }
  } catch (err) {
    if (bookingLockId) {
      try {
        await db.collection('booking_locks').doc(bookingLockId).remove()
      } catch (lockRemoveErr) {
        console.error('释放预约锁失败:', lockRemoveErr)
      }
    }

    if (bookingId) {
      try {
        await db.collection('bookings').doc(bookingId).remove()
      } catch (removeErr) {
        console.error('回滚预约记录失败:', removeErr)
      }
    }

    if (creditsDeducted && requiredCredits > 0) {
      try {
        await refundCredits(openid, requiredCredits)
      } catch (refundErr) {
        console.error('回滚课时失败:', refundErr)
      }
    }

    if (seatReserved) {
      try {
        await syncScheduleBookingCount(scheduleId)
      } catch (syncErr) {
        console.error('回滚名额失败:', syncErr)
      }
    }

    console.error('创建预约失败:', err)
    return { code: -1, message: err.message }
  }
}
