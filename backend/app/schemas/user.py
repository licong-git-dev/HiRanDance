"""用户数据模式"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.user import UserRole


class UserBase(BaseModel):
    """用户基础模式"""
    nickname: Optional[str] = "舞者"
    avatar: Optional[str] = ""
    phone: Optional[str] = None


class UserCreate(BaseModel):
    """用户创建模式（微信登录）"""
    code: str  # 微信登录code


class UserUpdate(UserBase):
    """用户更新模式"""
    pass


class UserResponse(UserBase):
    """用户响应模式"""
    id: int
    openid: str
    role: UserRole
    balance: int
    points: int
    membership_level: str
    is_active: bool
    created_at: datetime
    last_login_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserBriefResponse(BaseModel):
    """用户简要信息"""
    id: int
    nickname: str
    avatar: str
    balance: int
    points: int
    membership_level: str

    class Config:
        from_attributes = True


class WechatLoginRequest(BaseModel):
    """微信登录请求"""
    code: str
    nickname: Optional[str] = None
    avatar: Optional[str] = None


class TokenResponse(BaseModel):
    """令牌响应"""
    access_token: str
    token_type: str = "bearer"
    user: UserBriefResponse
