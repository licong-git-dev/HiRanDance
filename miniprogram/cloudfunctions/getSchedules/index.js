// 云函数 - 获取排课列表
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { scheduleId, date, courseId, teacherId, available } = event

  try {
    // 如果传入 scheduleId，返回单条排课详情
    if (scheduleId) {
      const scheduleRes = await db.collection('schedules').doc(scheduleId).get()
      return {
        code: 0,
        data: scheduleRes.data
      }
    }

    let query = {}

    // 日期筛选
    if (date) {
      query.date = date
    }

    // 课程筛选
    if (courseId) {
      query.courseId = courseId
    }

    // 老师筛选
    if (teacherId) {
      query.teacherId = teacherId
    }

    // 只获取未来或今天的排课
    const today = new Date().toISOString().split('T')[0]
    if (!date) {
      query.date = _.gte(today)
    }

    const schedulesRes = await db.collection('schedules')
      .where(query)
      .orderBy('date', 'asc')
      .orderBy('startTime', 'asc')
      .limit(50)
      .get()

    let list = schedulesRes.data

    // 过滤出有余量的排课
    if (available) {
      list = list.filter(s => (s.currentBookings || 0) < (s.maxCapacity || 0))
    }

    return {
      code: 0,
      data: {
        list: list
      }
    }
  } catch (err) {
    console.error('获取排课失败:', err)
    return { code: -1, message: err.message }
  }
}
