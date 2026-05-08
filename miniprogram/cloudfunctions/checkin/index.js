// 云函数 - 老师签到管理
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

async function getAuthorizedOperator(openid) {
  const userRes = await db.collection('users').where({
    openid,
    role: db.command.in(['teacher', 'admin'])
  }).get()

  if (userRes.data.length === 0) {
    return null
  }

  return userRes.data[0]
}

async function getScheduleById(scheduleId) {
  if (!scheduleId) {
    throw new Error('缺少排课信息')
  }

  const scheduleRes = await db.collection('schedules').doc(scheduleId).get()
  if (!scheduleRes.data) {
    throw new Error('排课不存在')
  }

  return scheduleRes.data
}

function canOperateSchedule(user, schedule, openid) {
  if (user.role === 'admin') {
    return true
  }

  return schedule.teacherOpenid === openid || schedule.teacherId === user._id
}

async function getAuthorizedSchedule({ user, openid, scheduleId, bookingId }) {
  let resolvedScheduleId = scheduleId

  if (bookingId) {
    const bookingRes = await db.collection('bookings').doc(bookingId).get()
    if (!bookingRes.data) {
      throw new Error('预约记录不存在')
    }

    if (scheduleId && bookingRes.data.scheduleId !== scheduleId) {
      throw new Error('预约不属于该排课')
    }

    resolvedScheduleId = bookingRes.data.scheduleId
  }

  const schedule = await getScheduleById(resolvedScheduleId)

  if (!canOperateSchedule(user, schedule, openid)) {
    throw new Error('无权操作该排课')
  }

  return schedule
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { action, bookingId, scheduleId, status, noticeContent, noticeTitle } = event
  // action: 'checkin' | 'markAbsent' | 'markLate' | 'getStudents' | 'sendNotice'

  try {
    const user = await getAuthorizedOperator(openid)

    if (!user) {
      return { code: -1, message: '无权限操作' }
    }

    // 获取学生列表
    if (action === 'getStudents') {
      const schedule = await getAuthorizedSchedule({ user, openid, scheduleId })
      const bookingsRes = await db.collection('bookings')
        .where({
          scheduleId,
          status: db.command.in(['confirmed', 'completed', 'absent'])
        })
        .get()

      const students = []
      for (const booking of bookingsRes.data) {
        const studentRes = await db.collection('users').doc(booking.userId).get()
        if (studentRes.data) {
          students.push({
            bookingId: booking._id,
            id: booking.userId,
            name: studentRes.data.nickname,
            phone: studentRes.data.phone || '',
            avatar: studentRes.data.avatar || '',
            checkedIn: booking.checkedIn || false,
            checkStatus: booking.checkStatus || 'pending',
            checkTime: booking.checkTime || '',
            credits: studentRes.data.balance || 0
          })
        }
      }

      return {
        code: 0,
        data: {
          schedule: {
            id: schedule._id,
            course_title: schedule.courseTitle,
            course_icon: schedule.courseIcon || '💃',
            date: schedule.date,
            start_time: schedule.startTime,
            end_time: schedule.endTime,
            location: schedule.location,
            teacher: schedule.teacherName,
            credits: schedule.credits || 1
          },
          students
        }
      }
    }

    // 签到
    if (action === 'checkin') {
      await getAuthorizedSchedule({ user, openid, scheduleId, bookingId })
      const bookingRes = await db.collection('bookings').doc(bookingId).get()
      if (!bookingRes.data) {
        return { code: -1, message: '预约记录不存在' }
      }
      if (bookingRes.data.status === 'cancelled') {
        return { code: -1, message: '预约已取消，无法签到' }
      }
      if (bookingRes.data.checkedIn) {
        return { code: -1, message: '该学生已签到' }
      }

      const now = new Date()
      const checkTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      await db.collection('bookings').doc(bookingId).update({
        data: {
          checkedIn: true,
          checkStatus: status || 'checked',
          checkTime,
          status: 'completed',
          updatedAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '签到成功',
        data: { checkTime }
      }
    }

    // 标记缺勤
    if (action === 'markAbsent') {
      await getAuthorizedSchedule({ user, openid, scheduleId, bookingId })
      const bookingRes = await db.collection('bookings').doc(bookingId).get()
      if (!bookingRes.data) {
        return { code: -1, message: '预约记录不存在' }
      }
      if (bookingRes.data.status === 'cancelled') {
        return { code: -1, message: '预约已取消' }
      }

      await db.collection('bookings').doc(bookingId).update({
        data: {
          checkedIn: false,
          checkStatus: 'absent',
          status: 'absent',
          updatedAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '已标记缺勤'
      }
    }

    // 标记迟到
    if (action === 'markLate') {
      await getAuthorizedSchedule({ user, openid, scheduleId, bookingId })
      const bookingRes = await db.collection('bookings').doc(bookingId).get()
      if (!bookingRes.data) {
        return { code: -1, message: '预约记录不存在' }
      }
      if (bookingRes.data.status === 'cancelled') {
        return { code: -1, message: '预约已取消，无法标记迟到' }
      }

      const now = new Date()
      const checkTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      await db.collection('bookings').doc(bookingId).update({
        data: {
          checkedIn: true,
          checkStatus: 'late',
          checkTime,
          status: 'completed',
          updatedAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '已标记迟到',
        data: { checkTime }
      }
    }

    // 发送通知
    if (action === 'sendNotice') {
      await getAuthorizedSchedule({ user, openid, scheduleId })
      await db.collection('notices').add({
        data: {
          title: noticeTitle || '课程通知',
          content: noticeContent || '',
          scheduleId: scheduleId || '',
          senderOpenid: openid,
          senderName: user.nickname || '',
          createdAt: db.serverDate()
        }
      })

      return {
        code: 0,
        message: '通知发送成功'
      }
    }

    return { code: -1, message: '无效操作' }
  } catch (err) {
    console.error('签到操作失败:', err)
    return { code: -1, message: err.message }
  }
}
