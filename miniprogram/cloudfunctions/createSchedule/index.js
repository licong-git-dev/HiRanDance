// 云函数 - 发布课程排期（老师/管理员）
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const {
    courseId,
    date,
    startTime,
    endTime,
    location,
    maxCapacity,
    repeatWeeks = 1
  } = event

  // 验证必填参数
  if (!courseId || !date || !startTime || !endTime || !location) {
    return { code: -1, message: '参数不完整' }
  }

  // 限制重复周数上限
  const safeRepeatWeeks = Math.min(Math.max(1, repeatWeeks), 12)

  try {
    // 验证老师/管理员权限
    const userRes = await db.collection('users').where({
      openid: openid,
      role: db.command.in(['teacher', 'admin'])
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '无权限操作' }
    }

    const teacher = userRes.data[0]

    // 获取课程信息
    const courseRes = await db.collection('courses').doc(courseId).get()
    if (!courseRes.data) {
      return { code: -1, message: '课程不存在' }
    }

    const course = courseRes.data
    const createdSchedules = []

    // 创建排课（支持多周重复）
    for (let week = 0; week < safeRepeatWeeks; week++) {
      const scheduleDate = new Date(date)
      scheduleDate.setDate(scheduleDate.getDate() + (week * 7))
      const dateStr = scheduleDate.toISOString().split('T')[0]

      // 检查是否已存在相同排课
      const existingSchedule = await db.collection('schedules').where({
        courseId: courseId,
        date: dateStr,
        startTime: startTime
      }).get()

      if (existingSchedule.data.length > 0) {
        continue // 跳过已存在的排课
      }

      const schedule = {
        courseId: courseId,
        courseTitle: course.title,
        courseIcon: course.icon || '💃',
        category: course.category,
        date: dateStr,
        startTime: startTime,
        endTime: endTime,
        location: location,
        teacherId: teacher._id,
        teacherOpenid: openid,
        teacherName: teacher.nickname || course.instructor,
        credits: course.credits || 1,
        maxCapacity: maxCapacity || course.maxCapacity || 20,
        currentBookings: 0,
        status: 'active',
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }

      const addRes = await db.collection('schedules').add({
        data: schedule
      })

      createdSchedules.push({
        _id: addRes._id,
        date: dateStr,
        startTime: startTime
      })
    }

    return {
      code: 0,
      message: `成功创建 ${createdSchedules.length} 个排课`,
      data: {
        schedules: createdSchedules
      }
    }
  } catch (err) {
    console.error('创建排课失败:', err)
    return { code: -1, message: err.message }
  }
}
