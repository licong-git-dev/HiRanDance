// 云函数 - 初始化测试数据
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  // 验证管理员权限
  const adminRes = await db.collection('users').where({
    openid: openid,
    role: 'admin'
  }).get()

  if (adminRes.data.length === 0) {
    return { code: -1, message: '仅管理员可执行初始化操作' }
  }

  const results = {
    courses: 0,
    packages: 0,
    schedules: 0
  }

  try {
    // 1. 初始化课程数据
    const coursesExist = await db.collection('courses').count()
    if (coursesExist.total === 0) {
      const courses = [
        {
          title: '燃脂 K-POP',
          category: 'adult',
          difficulty: 'intermediate',
          description: '跟随韩流音乐，感受K-POP的魅力！高强度燃脂，释放你的多巴胺',
          price: 120,
          credits: 1,
          duration: 90,
          maxCapacity: 20,
          icon: '💃',
          tags: '韩舞,流行,燃脂',
          instructor: 'Lisa T.',
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          title: '少儿街舞 HipHop',
          category: 'youth',
          difficulty: 'entry',
          description: '专为4-12岁少儿设计，培养节奏感和协调性',
          price: 150,
          credits: 1,
          duration: 60,
          maxCapacity: 15,
          icon: '⭐',
          tags: '少儿,街舞,入门',
          instructor: 'Jay Z.',
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          title: '优雅中国舞',
          category: 'senior',
          difficulty: 'entry',
          description: '传承国风之美，塑造优雅气质，适合各年龄段',
          price: 80,
          credits: 1,
          duration: 90,
          maxCapacity: 25,
          icon: '🌸',
          tags: '中国舞,养生,优雅',
          instructor: '王老师',
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          title: '爵士舞进阶',
          category: 'adult',
          difficulty: 'advanced',
          description: '适合有基础的学员，挑战高难度舞蹈动作',
          price: 150,
          credits: 2,
          duration: 120,
          maxCapacity: 15,
          icon: '🔥',
          tags: '爵士,进阶,高级',
          instructor: 'Lisa T.',
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          title: '拉丁舞入门',
          category: 'adult',
          difficulty: 'entry',
          description: '热情奔放的拉丁舞，零基础也能轻松学会',
          price: 100,
          credits: 1,
          duration: 90,
          maxCapacity: 20,
          icon: '💫',
          tags: '拉丁,入门,社交舞',
          instructor: '陈老师',
          status: 'active',
          createdAt: db.serverDate()
        }
      ]

      for (const course of courses) {
        await db.collection('courses').add({ data: course })
        results.courses++
      }
    }

    // 2. 初始化课时套餐数据
    const packagesExist = await db.collection('packages').count()
    if (packagesExist.total === 0) {
      const packages = [
        {
          name: '体验包',
          credits: 5,
          price: 299,
          originalPrice: 399,
          tag: '新人专享',
          discount: '7.5折',
          validDays: 30,
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          name: '月卡套餐',
          credits: 12,
          price: 599,
          originalPrice: 720,
          tag: '推荐',
          discount: '8.3折',
          validDays: 60,
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          name: '季卡套餐',
          credits: 40,
          price: 1599,
          originalPrice: 2400,
          tag: '超值',
          discount: '6.7折',
          validDays: 120,
          status: 'active',
          createdAt: db.serverDate()
        },
        {
          name: '年卡套餐',
          credits: 100,
          price: 2999,
          originalPrice: 6000,
          tag: '最划算',
          discount: '5折',
          validDays: 365,
          status: 'active',
          createdAt: db.serverDate()
        }
      ]

      for (const pkg of packages) {
        await db.collection('packages').add({ data: pkg })
        results.packages++
      }
    }

    // 3. 初始化未来7天的排课数据
    const schedulesExist = await db.collection('schedules').count()
    if (schedulesExist.total === 0) {
      const coursesRes = await db.collection('courses').get()
      const courseList = coursesRes.data

      if (courseList.length > 0) {
        const timeSlots = [
          { start: '09:00', end: '10:30' },
          { start: '10:30', end: '12:00' },
          { start: '14:00', end: '15:30' },
          { start: '15:30', end: '17:00' },
          { start: '19:00', end: '20:30' }
        ]

        for (let day = 0; day < 7; day++) {
          const date = new Date()
          date.setDate(date.getDate() + day)
          const dateStr = date.toISOString().split('T')[0]

          // 每天安排2-3节课
          const coursesPerDay = 2 + Math.floor(Math.random() * 2)
          const usedSlots = []

          for (let i = 0; i < coursesPerDay; i++) {
            const course = courseList[Math.floor(Math.random() * courseList.length)]
            let slotIndex
            do {
              slotIndex = Math.floor(Math.random() * timeSlots.length)
            } while (usedSlots.includes(slotIndex))
            usedSlots.push(slotIndex)

            const slot = timeSlots[slotIndex]

            await db.collection('schedules').add({
              data: {
                courseId: course._id,
                courseTitle: course.title,
                courseIcon: course.icon,
                category: course.category,
                date: dateStr,
                startTime: slot.start,
                endTime: slot.end,
                location: ['舞蹈室A', '舞蹈室B', '舞蹈室C'][Math.floor(Math.random() * 3)],
                teacherName: course.instructor,
                credits: course.credits,
                maxCapacity: course.maxCapacity,
                currentBookings: 0,
                status: 'active',
                createdAt: db.serverDate()
              }
            })
            results.schedules++
          }
        }
      }
    }

    return {
      code: 0,
      message: '初始化完成',
      data: results
    }
  } catch (err) {
    console.error('初始化失败:', err)
    return { code: -1, message: err.message }
  }
}
