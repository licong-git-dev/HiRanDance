// 云函数 - 管理员手动发放课时
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const { userId, credits, reason, requestId } = event

  // 校验课时数量
  if (!credits || typeof credits !== 'number' || credits <= 0 || credits > 100) {
    return { code: -1, message: '课时数量无效（1-100之间）' }
  }

  if (!userId) {
    return { code: -1, message: '请指定目标用户' }
  }

  try {
    // 验证管理员权限
    const adminRes = await db.collection('users').where({
      openid: openid,
      role: 'admin'
    }).get()

    if (adminRes.data.length === 0) {
      return { code: -1, message: '无权限操作' }
    }

    if (!requestId) {
      return { code: -1, message: '缺少请求标识' }
    }

    const existingIssue = await db.collection('credits_history').where({
      type: 'gift',
      issuedBy: openid,
      requestId
    }).limit(1).get()

    if (existingIssue.data.length > 0) {
      return {
        code: 0,
        message: '课时已发放，请勿重复提交',
        data: {
          credits,
          newBalance: existingIssue.data[0].balance
        }
      }
    }

    const issueLockId = `issue_${openid}_${requestId}`
    try {
      await db.collection('issue_credit_locks').add({
        data: {
          _id: issueLockId,
          userId,
          issuedBy: openid,
          requestId,
          createdAt: db.serverDate()
        }
      })
    } catch (lockErr) {
      return { code: -1, message: '发放请求处理中，请勿重复提交' }
    }

    // 获取目标用户信息
    const userRes = await db.collection('users').doc(userId).get()
    if (!userRes.data) {
      return { code: -1, message: '用户不存在' }
    }

    const user = userRes.data

    // 更新用户余额
    await db.collection('users').doc(userId).update({
      data: {
        balance: _.inc(credits),
        updatedAt: db.serverDate()
      }
    })

    const latestUserRes = await db.collection('users').doc(userId).get()
    const newBalance = latestUserRes.data ? (latestUserRes.data.balance || 0) : (user.balance || 0) + credits

    // 记录课时变动
    try {
      await db.collection('credits_history').add({
        data: {
          userId: userId,
          openid: user.openid,
          type: 'gift',
          amount: credits,
          balance: newBalance,
          title: '管理员发放',
          reason: reason,
          issuedBy: openid,
          requestId,
          createdAt: db.serverDate()
        }
      })
    } catch (historyErr) {
      await db.collection('users').doc(userId).update({
        data: {
          balance: _.inc(-credits),
          updatedAt: db.serverDate()
        }
      })
      await db.collection('issue_credit_locks').doc(issueLockId).remove()
      throw historyErr
    }

    await db.collection('issue_credit_locks').doc(issueLockId).remove()

    return {
      code: 0,
      message: '课时发放成功',
      data: {
        userName: user.nickname,
        credits: credits,
        newBalance: newBalance
      }
    }

  } catch (err) {
    console.error('发放课时失败:', err)
    return { code: -1, message: err.message }
  }
}
