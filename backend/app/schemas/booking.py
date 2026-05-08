"""预约数据模式"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.booking import BookingStatus


class BookingBase(BaseModel):
    """预约基础模式"""
    schedule_id: int
    remark: Optional[str] = None


class BookingCreate(BookingBase):
    """预约创建模式"""
    pass


class BookingCancel(BaseModel):
    """取消预约模式"""
    cancel_reason: Optional[str] = None


class BookingResponse(BaseModel):
    """预约响应模式"""
    id: int
    user_id: int
    schedule_id: int
    status: BookingStatus
    credits_used: int
    payment_method: str
    payment_amount: int
    remark: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    cancel_reason: Optional[str] = None
    created_at: datetime

    # 关联信息
    course_title: Optional[str] = None
    course_instructor: Optional[str] = None
    schedule_date: Optional[str] = None
    schedule_time: Optional[str] = None
    location: Optional[str] = None

    class Config:
        from_attributes = True


class BookingListResponse(BaseModel):
    """预约列表响应"""
    total: int
    items: list[BookingResponse]
