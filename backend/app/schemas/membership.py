"""会员卡数据模式"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
from app.models.membership import MembershipType


class MembershipCardBase(BaseModel):
    """会员卡基础模式"""
    name: str
    description: Optional[str] = None
    card_type: MembershipType
    price: float
    original_price: float
    credits: int = 0
    duration_months: int = 0
    benefits: Optional[str] = None
    color: str = "from-blue-400 to-cyan-300"


class MembershipCardCreate(MembershipCardBase):
    """会员卡创建模式"""
    pass


class MembershipCardUpdate(BaseModel):
    """会员卡更新模式"""
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    original_price: Optional[float] = None
    credits: Optional[int] = None
    duration_months: Optional[int] = None
    benefits: Optional[str] = None
    color: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class MembershipCardResponse(MembershipCardBase):
    """会员卡响应模式"""
    id: int
    is_active: bool
    sort_order: int
    created_at: datetime
    benefits_list: List[str] = []

    class Config:
        from_attributes = True


# 用户会员卡相关
class UserMembershipCardResponse(BaseModel):
    """用户会员卡响应模式"""
    id: int
    user_id: int
    card_id: int
    card_name: str
    card_type: MembershipType
    total_credits: int
    used_credits: int
    remaining_credits: int
    start_date: date
    expire_date: date
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# 订单相关
class OrderCreate(BaseModel):
    """订单创建模式"""
    product_id: int
    order_type: str = "membership"


class OrderResponse(BaseModel):
    """订单响应模式"""
    id: int
    order_no: str
    user_id: int
    order_type: str
    product_id: int
    product_name: str
    quantity: int
    total_amount: int
    paid_amount: int
    discount_amount: int
    payment_method: Optional[str] = None
    transaction_id: Optional[str] = None
    status: str
    paid_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class WechatPayRequest(BaseModel):
    """微信支付请求"""
    order_no: str


class WechatPayResponse(BaseModel):
    """微信支付响应（返回给小程序调起支付）"""
    appId: str
    timeStamp: str
    nonceStr: str
    package: str
    signType: str
    paySign: str
