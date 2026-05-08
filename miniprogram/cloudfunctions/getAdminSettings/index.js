const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 验证管理员权限
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]
    if (user.role !== 'admin') {
      return { code: -1, message: '无权限访问，仅管理员可用' }
    }

    // 尝试从数据库读取系统设置
    let settings = null
    try {
      const settingsRes = await db.collection('settings').limit(1).get()
      if (settingsRes.data.length > 0) {
        settings = settingsRes.data[0]
      }
    } catch (e) {
      // settings 集合可能不存在，使用默认值
    }

    // 如果没有找到设置，返回默认值
    if (!settings) {
      settings = {
        studioName: 'Hi~燃舞舞',
        phone: '400-123-4567',
        address: '北京市朝阳区xxx街道xxx号',
        businessHours: '09:00 - 21:00',
        notification: {
          bookingReminder: true,
          classReminder: true,
          reminderMinutes: 30,
          cancelNotice: true
        },
        booking: {
          maxAdvanceDays: 7,
          cancelDeadlineHours: 2,
          maxBookingsPerDay: 3
        },
        payment: {
          wechatId: 'HiRanDance',
          autoConfirm: false
        }
      }
    }

    return {
      code: 0,
      data: settings
    }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}
