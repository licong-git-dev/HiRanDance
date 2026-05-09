"""
Hi~燃舞舞 后端 API 服务

FastAPI 应用主入口
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api import api_router
from app.core.config import settings
from app.core.database import Base, engine
from app.core.errors import (
    http_exception_handler,
    unhandled_exception_handler,
    validation_exception_handler,
)
from app.core.middleware import AccessLogMiddleware, RequestIDMiddleware

logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时：创建数据库表
    Base.metadata.create_all(bind=engine)
    print("数据库表已创建/更新")

    # 初始化示例数据（首次启动时）
    await init_sample_data()

    yield

    # 关闭时的清理操作
    print("应用关闭")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="""
    Hi~燃舞舞 舞蹈工作室约课小程序后端 API

    ## 功能模块

    * **认证** - 微信登录、用户信息管理
    * **课程** - 课程列表、课程详情、排期管理
    * **预约** - 预约课程、取消预约、预约记录
    * **会员卡** - 会员卡购买、订单管理
    """,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan
)

# 中间件（注册顺序很重要：从下往上执行，所以 RequestID 应在最外层）
app.add_middleware(AccessLogMiddleware)
app.add_middleware(RequestIDMiddleware)

# CORS 配置：DEBUG 时允许所有来源；生产仅允许已知域名
if settings.DEBUG:
    _cors_origins: list[str] = ["*"]
    _cors_allow_credentials = False  # allow_origins=["*"] 时不能开 credentials
else:
    _cors_origins = [
        "https://my-coco-app.com",
        "https://www.my-coco-app.com",
        "https://servicewechat.com",  # 微信小程序运行时
    ]
    _cors_allow_credentials = True

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=_cors_allow_credentials,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)

# 统一异常处理
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

# 注册路由
app.include_router(api_router)


@app.get("/", tags=["根"])
async def root():
    """API 根路径"""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs"
    }


@app.get("/health", tags=["健康检查"])
async def health_check():
    """健康检查接口（liveness probe，无副作用）"""
    return {"status": "healthy", "version": settings.APP_VERSION}


@app.get("/health/ready", tags=["健康检查"])
async def readiness_check():
    """就绪检查（readiness probe）：验证 DB 可达。

    返回 200 表示能正常服务流量；503 表示依赖未就绪。
    """
    from fastapi import HTTPException

    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
        db_error: str | None = None
    except Exception as e:
        db_ok = False
        db_error = str(e)

    if not db_ok:
        raise HTTPException(status_code=503, detail=f"DB unreachable: {db_error}")

    return {"status": "ready", "database": "ok", "version": settings.APP_VERSION}


async def init_sample_data():
    """初始化示例数据"""
    from sqlalchemy.orm import Session
    from app.core.database import SessionLocal
    from app.models.course import Course, CourseSchedule, CourseCategory, CourseDifficulty, CourseStatus
    from app.models.membership import MembershipCard, MembershipType
    from app.models.user import User, UserRole
    from datetime import date, time, timedelta
    import json

    db: Session = SessionLocal()

    try:
        # 检查是否已有数据
        if db.query(Course).count() > 0:
            print("数据库已有数据，跳过初始化")
            return

        print("初始化示例数据...")

        # 创建管理员用户
        admin = User(
            openid="admin_openid",
            nickname="管理员",
            role=UserRole.ADMIN,
            balance=999,
            points=9999,
            membership_level="超级VIP"
        )
        db.add(admin)

        # 创建示例课程
        courses_data = [
            {
                "title": "燃脂 K-POP (BlackPink Style)",
                "description": "跟随韩流音乐，燃烧卡路里！适合喜欢K-POP的舞蹈爱好者。",
                "instructor": "Lisa T.",
                "category": CourseCategory.ADULT,
                "difficulty": CourseDifficulty.ENTRY,
                "image_url": "https://images.unsplash.com/photo-1621976498727-9e5d95e0921f?auto=format&fit=crop&w=600&q=80",
                "tags": "流行,燃脂,零基础",
                "price": 120,
                "credits": 1
            },
            {
                "title": "少儿街舞 HipHop 启蒙",
                "description": "专为少儿设计的街舞启蒙课程，培养节奏感和自信心。",
                "instructor": "Jay Z.",
                "category": CourseCategory.YOUTH,
                "difficulty": CourseDifficulty.ENTRY,
                "image_url": "https://images.unsplash.com/photo-1518834107812-67b0b7c58434?auto=format&fit=crop&w=600&q=80",
                "tags": "节奏感,自信,考级",
                "price": 150,
                "credits": 1
            },
            {
                "title": "优雅体态·中国舞",
                "description": "通过中国舞的训练，改善体态，提升气质。",
                "instructor": "王老师",
                "category": CourseCategory.SENIOR,
                "difficulty": CourseDifficulty.INTERMEDIATE,
                "image_url": "https://images.unsplash.com/photo-1516515429572-1b601630c775?auto=format&fit=crop&w=600&q=80",
                "tags": "身韵,气质,健康",
                "price": 80,
                "credits": 1
            },
            {
                "title": "高阶 Urban Choreography",
                "description": "Urban编舞进阶课程，挑战更高难度的编舞作品。",
                "instructor": "Sean",
                "category": CourseCategory.ADULT,
                "difficulty": CourseDifficulty.ADVANCED,
                "image_url": "https://images.unsplash.com/photo-1524594152303-9fd13543fe6e?auto=format&fit=crop&w=600&q=80",
                "tags": "编舞,控制,力量",
                "price": 180,
                "credits": 2
            },
            {
                "title": "Jazz Funk 爵士放克",
                "description": "融合爵士与放克风格，展现独特的舞蹈魅力。",
                "instructor": "Mia",
                "category": CourseCategory.ADULT,
                "difficulty": CourseDifficulty.INTERMEDIATE,
                "image_url": "https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?auto=format&fit=crop&w=600&q=80",
                "tags": "性感,线条,表现力",
                "price": 130,
                "credits": 1
            }
        ]

        courses = []
        for course_data in courses_data:
            course = Course(**course_data)
            db.add(course)
            courses.append(course)

        db.flush()  # 获取课程ID

        # 为每个课程创建未来7天的排期
        today = date.today()
        time_slots = [
            (time(9, 0), time(10, 30)),
            (time(14, 0), time(15, 30)),
            (time(16, 30), time(18, 0)),
            (time(19, 0), time(20, 30)),
        ]

        for course in courses:
            for day_offset in range(7):
                schedule_date = today + timedelta(days=day_offset)
                # 每个课程每天随机1-2个时段
                slot = time_slots[course.id % len(time_slots)]
                schedule = CourseSchedule(
                    course_id=course.id,
                    date=schedule_date,
                    start_time=slot[0],
                    end_time=slot[1],
                    max_capacity=20,
                    current_count=0,
                    location="舞蹈室A",
                    status=CourseStatus.ACTIVE
                )
                db.add(schedule)

        # 创建会员卡产品
        cards_data = [
            {
                "name": "体验次卡",
                "description": "新人首选，体验舞蹈的乐趣",
                "card_type": MembershipType.COUNT,
                "price": 99,
                "original_price": 240,
                "credits": 2,
                "duration_months": 0,
                "benefits": json.dumps(["全场通用", "有效期30天"]),
                "color": "from-blue-400 to-cyan-300",
                "sort_order": 1
            },
            {
                "name": "燃舞·季卡",
                "description": "畅跳一整季，燃烧你的热情",
                "card_type": MembershipType.TIME,
                "price": 1888,
                "original_price": 2588,
                "credits": 0,
                "duration_months": 3,
                "benefits": json.dumps(["无限畅跳", "送周边T恤", "优先约课"]),
                "color": "from-pink-500 to-rose-400",
                "sort_order": 2
            },
            {
                "name": "至尊·黑金年卡",
                "description": "尊享全年VIP待遇，专属定制服务",
                "card_type": MembershipType.TIME,
                "price": 5888,
                "original_price": 8888,
                "credits": 0,
                "duration_months": 12,
                "benefits": json.dumps(["全门店通用", "1对1私教2节", "专属储物柜", "生日好礼"]),
                "color": "from-yellow-400 to-amber-600",
                "sort_order": 3
            }
        ]

        for card_data in cards_data:
            card = MembershipCard(**card_data)
            db.add(card)

        db.commit()
        print("示例数据初始化完成！")

    except Exception as e:
        print(f"初始化数据失败: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
