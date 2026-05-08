const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户角色必须是 teacher 或 admin
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]
    if (user.role !== 'teacher' && user.role !== 'admin') {
      return { code: -1, message: '无权限访问' }
    }

    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const monthStartStr = monthStart.toISOString().split('T')[0]
    const monthEndStr = monthEnd.toISOString().split('T')[0]

    // 统计本月课程数（schedules 中的 date 是 YYYY-MM-DD 字符串）
    const monthCoursesRes = await db.collection('schedules').where({
      teacherOpenid: openid,
      date: _.gte(monthStartStr).and(_.lt(monthEndStr))
    }).count()

    const monthCourses = monthCoursesRes.total

    // 获取本月该老师的排课ID列表
    const monthSchedulesRes = await db.collection('schedules').where({
      teacherOpenid: openid,
      date: _.gte(monthStartStr).and(_.lt(monthEndStr))
    }).get()

    const scheduleIds = monthSchedulesRes.data.map(s => s._id)

    // 统计本月学生总数（去重）——通过排课关联预约
    let monthStudents = 0
    const studentSet = new Set()
    if (scheduleIds.length > 0) {
      // 分批查询（避免 in 操作符的限制）
      for (let i = 0; i < scheduleIds.length; i += 20) {
        const batch = scheduleIds.slice(i, i + 20)
        const bookingsRes = await db.collection('bookings').where({
          scheduleId: _.in(batch),
          status: _.in(['confirmed', 'completed'])
        }).get()
        bookingsRes.data.forEach(item => {
          if (item.openid) studentSet.add(item.openid)
        })
      }
      monthStudents = studentSet.size
    }

    // 计算出勤率
    let completedCount = 0
    let totalAttendable = 0
    if (scheduleIds.length > 0) {
      for (let i = 0; i < scheduleIds.length; i += 20) {
        const batch = scheduleIds.slice(i, i + 20)
        const completedRes = await db.collection('bookings').where({
          scheduleId: _.in(batch),
          status: 'completed'
        }).count()
        completedCount += completedRes.total

        const attendableRes = await db.collection('bookings').where({
          scheduleId: _.in(batch),
          status: _.in(['completed', 'absent'])
        }).count()
        totalAttendable += attendableRes.total
      }
    }

    const attendanceRate = totalAttendable > 0
      ? Math.round((completedCount / totalAttendable) * 100)
      : 100

    // 统计总课程数
    const totalCoursesRes = await db.collection('schedules').where({
      teacherOpenid: openid
    }).count()

    const totalCourses = totalCoursesRes.total

    return {
      code: 0,
      data: {
        monthCourses,
        monthStudents,
        attendanceRate,
        totalCourses
      }
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
