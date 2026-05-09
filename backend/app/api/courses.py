"""课程API路由"""
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.course import Course, CourseCategory, CourseSchedule, CourseStatus
from app.models.user import User
from app.schemas.course import (
    CourseCreate,
    CourseResponse,
    CourseUpdate,
    ScheduleCreate,
    ScheduleResponse,
    ScheduleWithCourseResponse,
)


def _course_to_response(course: Course) -> CourseResponse:
    return CourseResponse(
        id=course.id,
        title=course.title,
        description=course.description,
        instructor=course.instructor,
        category=course.category,
        difficulty=course.difficulty,
        image_url=course.image_url,
        tags=course.tags,
        price=course.price,
        credits=course.credits,
        is_active=course.is_active,
        created_at=course.created_at,
        tags_list=course.tags.split(",") if course.tags else [],
    )

router = APIRouter(prefix="/courses", tags=["课程"])


@router.get("", response_model=List[CourseResponse], summary="获取课程列表")
async def get_courses(
    category: Optional[CourseCategory] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    获取课程列表

    - **category**: 课程分类筛选（youth/adult/senior）
    - **keyword**: 关键词搜索（课程名称、导师）
    - **skip**: 跳过记录数
    - **limit**: 返回记录数
    """
    query = db.query(Course).filter(Course.is_active == True)

    if category:
        query = query.filter(Course.category == category)

    if keyword:
        query = query.filter(
            (Course.title.contains(keyword)) |
            (Course.instructor.contains(keyword))
        )

    courses = query.offset(skip).limit(limit).all()
    return [_course_to_response(c) for c in courses]


@router.get("/{course_id}", response_model=CourseResponse, summary="获取课程详情")
async def get_course(course_id: int, db: Session = Depends(get_db)):
    """获取单个课程的详细信息"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    return _course_to_response(course)


@router.get("/{course_id}/schedules", response_model=List[ScheduleResponse], summary="获取课程排期")
async def get_course_schedules(
    course_id: int,
    date_from: Optional[date] = Query(None, description="开始日期（也可用 start_date）"),
    date_to: Optional[date] = Query(None, description="结束日期（也可用 end_date）"),
    start_date: Optional[date] = Query(None, deprecated=True),
    end_date: Optional[date] = Query(None, deprecated=True),
    db: Session = Depends(get_db),
):
    """
    获取指定课程的排期列表

    - **course_id**: 课程ID
    - **date_from / date_to**: 日期范围（推荐参数名，与 /schedules/available 一致）
    - **start_date / end_date**: 旧参数名，仍兼容
    """
    # 参数兼容：新名优先，旧名兜底
    date_from = date_from or start_date
    date_to = date_to or end_date
    # 检查课程是否存在
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

    query = db.query(CourseSchedule).filter(
        CourseSchedule.course_id == course_id,
        CourseSchedule.status == CourseStatus.ACTIVE
    )

    if date_from:
        query = query.filter(CourseSchedule.date >= date_from)
    if date_to:
        query = query.filter(CourseSchedule.date <= date_to)

    schedules = query.order_by(CourseSchedule.date, CourseSchedule.start_time).all()

    result = []
    for schedule in schedules:
        data = ScheduleResponse(
            id=schedule.id,
            course_id=schedule.course_id,
            date=schedule.date,
            start_time=schedule.start_time,
            end_time=schedule.end_time,
            max_capacity=schedule.max_capacity,
            current_count=schedule.current_count,
            location=schedule.location,
            status=schedule.status,
            created_at=schedule.created_at,
            course_title=course.title,
            course_instructor=course.instructor,
            course_category=course.category
        )
        result.append(data)

    return result


@router.get(
    "/schedules/available",
    response_model=List[ScheduleWithCourseResponse],
    summary="获取可预约排期",
)
async def get_available_schedules(
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    category: Optional[CourseCategory] = None,
    only_available: bool = Query(False, description="仅返回未满员的排期"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """
    获取所有可预约的课程排期

    - **date_from / date_to**: 日期范围（默认从今天起）
    - **category**: 课程分类筛选
    - **only_available**: 只看尚有名额的排期
    - **skip / limit**: 分页（最大 200）
    """
    from datetime import date as date_type

    # joinedload 一次拉出 Course，避免 N+1
    query = (
        db.query(CourseSchedule)
        .options(joinedload(CourseSchedule.course))
        .join(Course, CourseSchedule.course_id == Course.id)
        .filter(
            CourseSchedule.status == CourseStatus.ACTIVE,
            Course.is_active == True,
        )
    )

    # 默认只显示今天及以后的课程
    if not date_from:
        date_from = date_type.today()
    query = query.filter(CourseSchedule.date >= date_from)

    if date_to:
        query = query.filter(CourseSchedule.date <= date_to)

    if category:
        query = query.filter(Course.category == category)

    if only_available:
        query = query.filter(CourseSchedule.current_count < CourseSchedule.max_capacity)

    schedules = (
        query.order_by(CourseSchedule.date, CourseSchedule.start_time)
        .offset(skip)
        .limit(limit)
        .all()
    )

    result: list[ScheduleWithCourseResponse] = []
    for schedule in schedules:
        # schedule.course 已通过 joinedload 预加载，无额外 SQL
        course = schedule.course
        result.append(
            ScheduleWithCourseResponse(
                id=schedule.id,
                course_id=schedule.course_id,
                date=schedule.date,
                start_time=schedule.start_time,
                end_time=schedule.end_time,
                max_capacity=schedule.max_capacity,
                current_count=schedule.current_count,
                location=schedule.location,
                status=schedule.status,
                created_at=schedule.created_at,
                course_title=course.title,
                course_instructor=course.instructor,
                course_category=course.category,
                course=_course_to_response(course),
            )
        )

    return result


# ========== 管理员接口 ==========

@router.post("", response_model=CourseResponse, summary="创建课程（管理员）")
async def create_course(
    course_data: CourseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """创建新课程（需要管理员权限）"""
    from app.models.user import UserRole

    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="无权限操作")

    course = Course(**course_data.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)

    return CourseResponse(
        id=course.id,
        title=course.title,
        description=course.description,
        instructor=course.instructor,
        category=course.category,
        difficulty=course.difficulty,
        image_url=course.image_url,
        tags=course.tags,
        price=course.price,
        credits=course.credits,
        is_active=course.is_active,
        created_at=course.created_at,
        tags_list=course.tags.split(",") if course.tags else []
    )


@router.post("/schedules", response_model=ScheduleResponse, summary="创建排期（管理员）")
async def create_schedule(
    schedule_data: ScheduleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """创建课程排期（需要管理员权限）"""
    from app.models.user import UserRole

    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="无权限操作")

    # 检查课程是否存在
    course = db.query(Course).filter(Course.id == schedule_data.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

    schedule = CourseSchedule(**schedule_data.model_dump())
    db.add(schedule)
    db.commit()
    db.refresh(schedule)

    return ScheduleResponse(
        id=schedule.id,
        course_id=schedule.course_id,
        date=schedule.date,
        start_time=schedule.start_time,
        end_time=schedule.end_time,
        max_capacity=schedule.max_capacity,
        current_count=schedule.current_count,
        location=schedule.location,
        status=schedule.status,
        created_at=schedule.created_at,
        course_title=course.title,
        course_instructor=course.instructor,
        course_category=course.category
    )
