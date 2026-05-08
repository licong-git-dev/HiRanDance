"""课程数据模式"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date, time
from app.models.course import CourseCategory, CourseDifficulty, CourseStatus


class CourseBase(BaseModel):
    """课程基础模式"""
    title: str
    description: Optional[str] = None
    instructor: str
    category: CourseCategory
    difficulty: CourseDifficulty = CourseDifficulty.ENTRY
    image_url: Optional[str] = ""
    tags: Optional[str] = ""
    price: float = 0
    credits: int = 1


class CourseCreate(CourseBase):
    """课程创建模式"""
    pass


class CourseUpdate(BaseModel):
    """课程更新模式"""
    title: Optional[str] = None
    description: Optional[str] = None
    instructor: Optional[str] = None
    category: Optional[CourseCategory] = None
    difficulty: Optional[CourseDifficulty] = None
    image_url: Optional[str] = None
    tags: Optional[str] = None
    price: Optional[float] = None
    credits: Optional[int] = None
    is_active: Optional[bool] = None


class CourseResponse(CourseBase):
    """课程响应模式"""
    id: int
    is_active: bool
    created_at: datetime
    tags_list: List[str] = []

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_with_tags(cls, course):
        """从ORM对象创建，处理标签"""
        data = {
            "id": course.id,
            "title": course.title,
            "description": course.description,
            "instructor": course.instructor,
            "category": course.category,
            "difficulty": course.difficulty,
            "image_url": course.image_url,
            "tags": course.tags,
            "price": course.price,
            "credits": course.credits,
            "is_active": course.is_active,
            "created_at": course.created_at,
            "tags_list": course.tags.split(",") if course.tags else []
        }
        return cls(**data)


# 课程排期相关
class ScheduleBase(BaseModel):
    """排期基础模式"""
    course_id: int
    date: date
    start_time: time
    end_time: time
    max_capacity: int = 20
    location: str = "舞蹈室A"


class ScheduleCreate(ScheduleBase):
    """排期创建模式"""
    pass


class ScheduleUpdate(BaseModel):
    """排期更新模式"""
    date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    max_capacity: Optional[int] = None
    location: Optional[str] = None
    status: Optional[CourseStatus] = None


class ScheduleResponse(ScheduleBase):
    """排期响应模式"""
    id: int
    current_count: int
    status: CourseStatus
    created_at: datetime
    # 关联的课程信息
    course_title: Optional[str] = None
    course_instructor: Optional[str] = None
    course_category: Optional[CourseCategory] = None

    class Config:
        from_attributes = True


class ScheduleWithCourseResponse(ScheduleResponse):
    """带课程信息的排期响应"""
    course: Optional[CourseResponse] = None
