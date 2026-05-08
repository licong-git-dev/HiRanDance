"""课程模型"""
from sqlalchemy import Column, Integer, String, DateTime, Enum, Boolean, Text, Date, Time, Float, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.core.database import Base


class CourseCategory(str, enum.Enum):
    """课程分类枚举"""
    YOUTH = "youth"  # 少儿
    ADULT = "adult"  # 成人
    SENIOR = "senior"  # 中老年


class CourseDifficulty(str, enum.Enum):
    """课程难度枚举"""
    ENTRY = "entry"  # 入门
    INTERMEDIATE = "intermediate"  # 进阶
    ADVANCED = "advanced"  # 高阶


class CourseStatus(str, enum.Enum):
    """课程状态枚举"""
    ACTIVE = "active"  # 开放预约
    FULL = "full"  # 已满
    CANCELLED = "cancelled"  # 已取消
    COMPLETED = "completed"  # 已结束


class Course(Base):
    """课程模板表（课程类型）"""
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # 基本信息
    title = Column(String(100), nullable=False, comment="课程名称")
    description = Column(Text, nullable=True, comment="课程描述")
    instructor = Column(String(50), nullable=False, comment="导师名称")
    category = Column(Enum(CourseCategory), nullable=False, comment="课程分类")
    difficulty = Column(Enum(CourseDifficulty), default=CourseDifficulty.ENTRY, comment="难度等级")

    # 展示信息
    image_url = Column(String(500), default="", comment="课程封面图")
    tags = Column(String(200), default="", comment="标签，逗号分隔")

    # 价格
    price = Column(Float, default=0, comment="单次价格")
    credits = Column(Integer, default=1, comment="消耗课时数")

    # 状态
    is_active = Column(Boolean, default=True, comment="是否启用")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    # 关联关系
    schedules = relationship("CourseSchedule", back_populates="course")

    def __repr__(self):
        return f"<Course {self.title}>"


class CourseSchedule(Base):
    """课程排期表（具体上课时间）"""
    __tablename__ = "course_schedules"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False, index=True, comment="课程ID")

    # 时间安排
    date = Column(Date, nullable=False, comment="上课日期")
    start_time = Column(Time, nullable=False, comment="开始时间")
    end_time = Column(Time, nullable=False, comment="结束时间")

    # 容量
    max_capacity = Column(Integer, default=20, comment="最大人数")
    current_count = Column(Integer, default=0, comment="当前预约人数")

    # 地点
    location = Column(String(100), default="舞蹈室A", comment="上课地点")

    # 状态
    status = Column(Enum(CourseStatus), default=CourseStatus.ACTIVE, comment="课程状态")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    # 关联关系
    course = relationship("Course", back_populates="schedules")
    bookings = relationship("Booking", back_populates="schedule")

    def __repr__(self):
        return f"<CourseSchedule {self.course_id} - {self.date}>"
