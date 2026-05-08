"""预约API路由"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.course import Course, CourseSchedule, CourseStatus
from app.models.booking import Booking, BookingStatus
from app.schemas.booking import BookingCreate, BookingCancel, BookingResponse, BookingListResponse

router = APIRouter(prefix="/bookings", tags=["预约"])


@router.post("", response_model=BookingResponse, summary="创建预约")
async def create_booking(
    booking_data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    创建课程预约

    - **schedule_id**: 排期ID
    - **remark**: 备注（可选）
    """
    # 获取排期信息
    schedule = db.query(CourseSchedule).filter(CourseSchedule.id == booking_data.schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="排期不存在")

    # 检查排期状态
    if schedule.status != CourseStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="该课程暂不可预约")

    # 检查是否已满
    if schedule.current_count >= schedule.max_capacity:
        raise HTTPException(status_code=400, detail="该课程已满员")

    # 检查用户是否已预约
    existing = db.query(Booking).filter(
        Booking.user_id == current_user.id,
        Booking.schedule_id == schedule.id,
        Booking.status.in_([BookingStatus.PENDING, BookingStatus.CONFIRMED])
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="您已预约该课程")

    # 获取课程信息
    course = db.query(Course).filter(Course.id == schedule.course_id).first()

    # 检查用户课时余额
    if current_user.balance < course.credits:
        raise HTTPException(status_code=400, detail="课时余额不足，请先购买会员卡")

    # 创建预约
    booking = Booking(
        user_id=current_user.id,
        schedule_id=schedule.id,
        status=BookingStatus.CONFIRMED,
        credits_used=course.credits,
        payment_method="credits",
        remark=booking_data.remark
    )
    db.add(booking)

    # 扣除用户课时
    current_user.balance -= course.credits

    # 更新排期人数
    schedule.current_count += 1
    if schedule.current_count >= schedule.max_capacity:
        schedule.status = CourseStatus.FULL

    db.commit()
    db.refresh(booking)

    return BookingResponse(
        id=booking.id,
        user_id=booking.user_id,
        schedule_id=booking.schedule_id,
        status=booking.status,
        credits_used=booking.credits_used,
        payment_method=booking.payment_method,
        payment_amount=booking.payment_amount,
        remark=booking.remark,
        created_at=booking.created_at,
        course_title=course.title,
        course_instructor=course.instructor,
        schedule_date=str(schedule.date),
        schedule_time=f"{schedule.start_time.strftime('%H:%M')}-{schedule.end_time.strftime('%H:%M')}",
        location=schedule.location
    )


@router.get("", response_model=BookingListResponse, summary="获取我的预约")
async def get_my_bookings(
    status: Optional[BookingStatus] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    获取当前用户的预约记录

    - **status**: 预约状态筛选
    - **skip**: 跳过记录数
    - **limit**: 返回记录数
    """
    query = db.query(Booking).filter(Booking.user_id == current_user.id)

    if status:
        query = query.filter(Booking.status == status)

    total = query.count()
    bookings = query.order_by(Booking.created_at.desc()).offset(skip).limit(limit).all()

    items = []
    for booking in bookings:
        schedule = db.query(CourseSchedule).filter(CourseSchedule.id == booking.schedule_id).first()
        course = db.query(Course).filter(Course.id == schedule.course_id).first() if schedule else None

        items.append(BookingResponse(
            id=booking.id,
            user_id=booking.user_id,
            schedule_id=booking.schedule_id,
            status=booking.status,
            credits_used=booking.credits_used,
            payment_method=booking.payment_method,
            payment_amount=booking.payment_amount,
            remark=booking.remark,
            cancelled_at=booking.cancelled_at,
            cancel_reason=booking.cancel_reason,
            created_at=booking.created_at,
            course_title=course.title if course else None,
            course_instructor=course.instructor if course else None,
            schedule_date=str(schedule.date) if schedule else None,
            schedule_time=f"{schedule.start_time.strftime('%H:%M')}-{schedule.end_time.strftime('%H:%M')}" if schedule else None,
            location=schedule.location if schedule else None
        ))

    return BookingListResponse(total=total, items=items)


@router.get("/{booking_id}", response_model=BookingResponse, summary="获取预约详情")
async def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取预约详情"""
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id
    ).first()

    if not booking:
        raise HTTPException(status_code=404, detail="预约不存在")

    schedule = db.query(CourseSchedule).filter(CourseSchedule.id == booking.schedule_id).first()
    course = db.query(Course).filter(Course.id == schedule.course_id).first() if schedule else None

    return BookingResponse(
        id=booking.id,
        user_id=booking.user_id,
        schedule_id=booking.schedule_id,
        status=booking.status,
        credits_used=booking.credits_used,
        payment_method=booking.payment_method,
        payment_amount=booking.payment_amount,
        remark=booking.remark,
        cancelled_at=booking.cancelled_at,
        cancel_reason=booking.cancel_reason,
        created_at=booking.created_at,
        course_title=course.title if course else None,
        course_instructor=course.instructor if course else None,
        schedule_date=str(schedule.date) if schedule else None,
        schedule_time=f"{schedule.start_time.strftime('%H:%M')}-{schedule.end_time.strftime('%H:%M')}" if schedule else None,
        location=schedule.location if schedule else None
    )


@router.post("/{booking_id}/cancel", response_model=BookingResponse, summary="取消预约")
async def cancel_booking(
    booking_id: int,
    cancel_data: BookingCancel,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    取消预约

    - **booking_id**: 预约ID
    - **cancel_reason**: 取消原因（可选）
    """
    booking = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id
    ).first()

    if not booking:
        raise HTTPException(status_code=404, detail="预约不存在")

    if booking.status == BookingStatus.CANCELLED:
        raise HTTPException(status_code=400, detail="预约已取消")

    if booking.status == BookingStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="课程已完成，无法取消")

    # 更新预约状态
    booking.status = BookingStatus.CANCELLED
    booking.cancelled_at = datetime.utcnow()
    booking.cancel_reason = cancel_data.cancel_reason

    # 退还课时
    current_user.balance += booking.credits_used

    # 更新排期人数
    schedule = db.query(CourseSchedule).filter(CourseSchedule.id == booking.schedule_id).first()
    if schedule:
        schedule.current_count -= 1
        if schedule.status == CourseStatus.FULL:
            schedule.status = CourseStatus.ACTIVE

    db.commit()
    db.refresh(booking)

    course = db.query(Course).filter(Course.id == schedule.course_id).first() if schedule else None

    return BookingResponse(
        id=booking.id,
        user_id=booking.user_id,
        schedule_id=booking.schedule_id,
        status=booking.status,
        credits_used=booking.credits_used,
        payment_method=booking.payment_method,
        payment_amount=booking.payment_amount,
        remark=booking.remark,
        cancelled_at=booking.cancelled_at,
        cancel_reason=booking.cancel_reason,
        created_at=booking.created_at,
        course_title=course.title if course else None,
        course_instructor=course.instructor if course else None,
        schedule_date=str(schedule.date) if schedule else None,
        schedule_time=f"{schedule.start_time.strftime('%H:%M')}-{schedule.end_time.strftime('%H:%M')}" if schedule else None,
        location=schedule.location if schedule else None
    )
