"""课程API路由"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.course import Course, CourseSchedule, CourseCategory, CourseStatus
from app.schemas.course import (
    CourseResponse, CourseCreate, CourseUpdate,
    ScheduleResponse, ScheduleCreate, ScheduleWithCourseResponse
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

    # 处理标签
    result = []
    for course in courses:
        data = CourseResponse(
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
        result.append(data)

    return result


@router.get("/{course_id}", response_model=CourseResponse, summary="获取课程详情")
async def get_course(course_id: int, db: Session = Depends(get_db)):
    """获取单个课程的详细信息"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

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


@router.get("/{course_id}/schedules", response_model=List[ScheduleResponse], summary="获取课程排期")
async def get_course_schedules(
    course_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db)
):
    """
    获取指定课程的排期列表

    - **course_id**: 课程ID
    - **start_date**: 开始日期筛选
    - **end_date**: 结束日期筛选
    """
    # 检查课程是否存在
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

    query = db.query(CourseSchedule).filter(
        CourseSchedule.course_id == course_id,
        CourseSchedule.status == CourseStatus.ACTIVE
    )

    if start_date:
        query = query.filter(CourseSchedule.date >= start_date)
    if end_date:
        query = query.filter(CourseSchedule.date <= end_date)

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


@router.get("/schedules/available", response_model=List[ScheduleWithCourseResponse], summary="获取可预约排期")
async def get_available_schedules(
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    category: Optional[CourseCategory] = None,
    db: Session = Depends(get_db)
):
    """
    获取所有可预约的课程排期

    - **date_from**: 开始日期
    - **date_to**: 结束日期
    - **category**: 课程分类筛选
    """
    from datetime import date as date_type

    query = db.query(CourseSchedule).join(Course).filter(
        CourseSchedule.status == CourseStatus.ACTIVE,
        Course.is_active == True
    )

    # 默认只显示今天及以后的课程
    if not date_from:
        date_from = date_type.today()
    query = query.filter(CourseSchedule.date >= date_from)

    if date_to:
        query = query.filter(CourseSchedule.date <= date_to)

    if category:
        query = query.filter(Course.category == category)

    schedules = query.order_by(CourseSchedule.date, CourseSchedule.start_time).all()

    result = []
    for schedule in schedules:
        course = db.query(Course).filter(Course.id == schedule.course_id).first()
        course_response = CourseResponse(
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

        data = ScheduleWithCourseResponse(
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
            course=course_response
        )
        result.append(data)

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
