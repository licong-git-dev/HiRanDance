"""会员卡模型"""
from sqlalchemy import Column, Integer, String, DateTime, Enum, Boolean, Text, ForeignKey, Float, Date
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.core.database import Base


class MembershipType(str, enum.Enum):
    """会员卡类型枚举"""
    COUNT = "count"  # 次卡
    TIME = "time"  # 时间卡


class MembershipCard(Base):
    """会员卡产品表（卡种）"""
    __tablename__ = "membership_cards"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # 基本信息
    name = Column(String(100), nullable=False, comment="卡名称")
    description = Column(Text, nullable=True, comment="卡描述")
    card_type = Column(Enum(MembershipType), nullable=False, comment="卡类型")

    # 价格
    price = Column(Float, nullable=False, comment="售价")
    original_price = Column(Float, nullable=False, comment="原价")

    # 权益
    credits = Column(Integer, default=0, comment="包含课时数（次卡）")
    duration_months = Column(Integer, default=0, comment="有效期月数（时间卡）")
    benefits = Column(Text, nullable=True, comment="权益说明，JSON格式")

    # 展示
    color = Column(String(100), default="from-blue-400 to-cyan-300", comment="卡片渐变色")
    sort_order = Column(Integer, default=0, comment="排序")

    # 状态
    is_active = Column(Boolean, default=True, comment="是否上架")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    def __repr__(self):
        return f"<MembershipCard {self.name}>"


class UserMembershipCard(Base):
    """用户已购会员卡表"""
    __tablename__ = "user_membership_cards"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    # 关联
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True, comment="用户ID")
    card_id = Column(Integer, nullable=False, comment="会员卡产品ID")

    # 卡信息（冗余存储，防止卡种修改影响历史记录）
    card_name = Column(String(100), nullable=False, comment="卡名称")
    card_type = Column(Enum(MembershipType), nullable=False, comment="卡类型")

    # 使用情况
    total_credits = Column(Integer, default=0, comment="总课时")
    used_credits = Column(Integer, default=0, comment="已用课时")
    remaining_credits = Column(Integer, default=0, comment="剩余课时")

    # 有效期
    start_date = Column(Date, nullable=False, comment="生效日期")
    expire_date = Column(Date, nullable=False, comment="过期日期")

    # 支付信息
    paid_amount = Column(Integer, default=0, comment="支付金额（分）")
    payment_method = Column(String(50), default="wechat", comment="支付方式")
    transaction_id = Column(String(100), nullable=True, comment="交易号")

    # 状态
    is_active = Column(Boolean, default=True, comment="是否有效")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="购买时间")

    # 关联关系
    user = relationship("User", back_populates="membership_cards")

    def __repr__(self):
        return f"<UserMembershipCard {self.card_name} - User {self.user_id}>"


class Order(Base):
    """订单表"""
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    order_no = Column(String(50), unique=True, nullable=False, index=True, comment="订单号")

    # 关联
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True, comment="用户ID")

    # 订单信息
    order_type = Column(String(50), default="membership", comment="订单类型: membership/course")
    product_id = Column(Integer, nullable=False, comment="商品ID")
    product_name = Column(String(100), nullable=False, comment="商品名称")
    quantity = Column(Integer, default=1, comment="数量")

    # 金额
    total_amount = Column(Integer, nullable=False, comment="总金额（分）")
    paid_amount = Column(Integer, default=0, comment="实付金额（分）")
    discount_amount = Column(Integer, default=0, comment="优惠金额（分）")

    # 支付信息
    payment_method = Column(String(50), nullable=True, comment="支付方式")
    transaction_id = Column(String(100), nullable=True, comment="微信交易号")
    paid_at = Column(DateTime, nullable=True, comment="支付时间")

    # 状态
    status = Column(String(50), default="pending", comment="订单状态: pending/paid/cancelled/refunded")

    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    def __repr__(self):
        return f"<Order {self.order_no}>"
