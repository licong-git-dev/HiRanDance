"""用户模型"""
from sqlalchemy import Column, Integer, String, DateTime, Enum, Boolean, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.core.database import Base


class UserRole(str, enum.Enum):
    """用户角色枚举"""
    GUEST = "guest"
    MEMBER = "member"
    ADMIN = "admin"


class User(Base):
    """用户表"""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    openid = Column(String(100), unique=True, index=True, comment="微信OpenID")
    unionid = Column(String(100), unique=True, nullable=True, comment="微信UnionID")

    # 基本信息
    nickname = Column(String(50), default="舞者", comment="昵称")
    avatar = Column(String(500), default="", comment="头像URL")
    phone = Column(String(20), nullable=True, comment="手机号")

    # 账户信息
    role = Column(Enum(UserRole), default=UserRole.MEMBER, comment="角色")
    balance = Column(Integer, default=0, comment="剩余课时")
    points = Column(Integer, default=0, comment="积分")
    membership_level = Column(String(50), default="普通会员", comment="会员等级")

    # 状态
    is_active = Column(Boolean, default=True, comment="是否激活")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    last_login_at = Column(DateTime, nullable=True, comment="最后登录时间")

    # 关联关系
    bookings = relationship("Booking", back_populates="user")
    membership_cards = relationship("UserMembershipCard", back_populates="user")

    def __repr__(self):
        return f"<User {self.nickname}>"
