"""预约模型"""
from sqlalchemy import Column, Integer, String, DateTime, Enum, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.core.database import Base


class BookingStatus(str, enum.Enum):
    """预约状态枚举"""
    PENDING = "pending"  # 待确认
    CONFIRMED = "confirmed"  # 已确认
    CANCELLED = "cancelled"  # 已取消
    COMPLETED = "completed"  # 已完成
    ABSENT = "absent"  # 缺席


class Booking(Base):
    """预约记录表"""
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # 关联
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True, comment="用户ID")
    schedule_id = Column(Integer, ForeignKey("course_schedules.id"), nullable=False, index=True, comment="排期ID")

    # 状态
    status = Column(Enum(BookingStatus), default=BookingStatus.CONFIRMED, comment="预约状态")

    # 支付信息
    credits_used = Column(Integer, default=1, comment="消耗课时")
    payment_method = Column(String(50), default="credits", comment="支付方式: credits/wechat")
    payment_amount = Column(Integer, default=0, comment="支付金额（分）")

    # 备注
    remark = Column(Text, nullable=True, comment="备注")

    # 取消信息
    cancelled_at = Column(DateTime, nullable=True, comment="取消时间")
    cancel_reason = Column(String(200), nullable=True, comment="取消原因")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    # 关联关系
    user = relationship("User", back_populates="bookings")
    schedule = relationship("CourseSchedule", back_populates="bookings")

    def __repr__(self):
        return f"<Booking {self.id} - User {self.user_id}>"
