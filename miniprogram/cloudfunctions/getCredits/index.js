// 云函数 - 获取用户课时信息
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({
      openid: openid
    }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data[0]

    // 获取本月消费统计
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    const monthlyUsed = await db.collection('credits_history').where({
      openid: openid,
      type: 'consume',
      createdAt: _.gte(monthStart)
    }).get()

    const monthlyAdded = await db.collection('credits_history').where({
      openid: openid,
      type: _.in(['add', 'gift']),
      createdAt: _.gte(monthStart)
    }).get()

    // 计算消费和充值总额
    const usedTotal = monthlyUsed.data.reduce((sum, item) => sum + Math.abs(item.amount), 0)
    const addedTotal = monthlyAdded.data.reduce((sum, item) => sum + item.amount, 0)

    // 从历史记录计算总消耗（替代不存在的 user.totalUsed 字段）
    const allConsumed = await db.collection('credits_history').where({
      openid: openid,
      type: 'consume'
    }).get()
    const totalUsed = allConsumed.data.reduce((sum, item) => sum + Math.abs(item.amount), 0)

    // 获取历史记录
    const historyRes = await db.collection('credits_history').where({
      openid: openid
    }).orderBy('createdAt', 'desc').limit(50).get()

    return {
      code: 0,
      data: {
        credits: {
          balance: user.balance || 0,
          used: totalUsed,
          expiringSoon: 0,
          expiryDate: ''
        },
        monthlyStats: {
          used: usedTotal,
          added: addedTotal
        },
        history: historyRes.data.map(item => ({
          id: item._id,
          type: item.type,
          title: item.title,
          amount: item.amount,
          balance: item.balance,
          date: formatDate(item.createdAt),
          time: formatTime(item.createdAt),
          teacher: item.teacher || '',
          reason: item.reason || ''
        }))
      }
    }
  } catch (err) {
    console.error('获取课时信息失败:', err)
    return { code: -1, message: err.message }
  }
}

function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatTime(date) {
  if (!date) return ''
  const d = new Date(date)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
