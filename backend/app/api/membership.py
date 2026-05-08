"""会员卡API路由"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from datetime import date, timedelta
import uuid
import json

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.membership import MembershipCard, UserMembershipCard, Order, MembershipType
from app.schemas.membership import (
    MembershipCardResponse, MembershipCardCreate,
    UserMembershipCardResponse, OrderCreate, OrderResponse
)

router = APIRouter(prefix="/membership", tags=["会员卡"])


@router.get("/cards", response_model=List[MembershipCardResponse], summary="获取会员卡列表")
async def get_membership_cards(db: Session = Depends(get_db)):
    """获取所有可购买的会员卡"""
    cards = db.query(MembershipCard).filter(
        MembershipCard.is_active == True
    ).order_by(MembershipCard.sort_order).all()

    result = []
    for card in cards:
        benefits_list = []
        if card.benefits:
            try:
                benefits_list = json.loads(card.benefits)
            except:
                benefits_list = card.benefits.split(",")

        result.append(MembershipCardResponse(
            id=card.id,
            name=card.name,
            description=card.description,
            card_type=card.card_type,
            price=card.price,
            original_price=card.original_price,
            credits=card.credits,
            duration_months=card.duration_months,
            benefits=card.benefits,
            color=card.color,
            is_active=card.is_active,
            sort_order=card.sort_order,
            created_at=card.created_at,
            benefits_list=benefits_list
        ))

    return result


@router.get("/cards/{card_id}", response_model=MembershipCardResponse, summary="获取会员卡详情")
async def get_membership_card(card_id: int, db: Session = Depends(get_db)):
    """获取会员卡详情"""
    card = db.query(MembershipCard).filter(MembershipCard.id == card_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="会员卡不存在")

    benefits_list = []
    if card.benefits:
        try:
            benefits_list = json.loads(card.benefits)
        except:
            benefits_list = card.benefits.split(",")

    return MembershipCardResponse(
        id=card.id,
        name=card.name,
        description=card.description,
        card_type=card.card_type,
        price=card.price,
        original_price=card.original_price,
        credits=card.credits,
        duration_months=card.duration_months,
        benefits=card.benefits,
        color=card.color,
        is_active=card.is_active,
        sort_order=card.sort_order,
        created_at=card.created_at,
        benefits_list=benefits_list
    )


@router.get("/my-cards", response_model=List[UserMembershipCardResponse], summary="获取我的会员卡")
async def get_my_cards(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取当前用户已购买的会员卡"""
    cards = db.query(UserMembershipCard).filter(
        UserMembershipCard.user_id == current_user.id
    ).order_by(UserMembershipCard.created_at.desc()).all()

    return cards


@router.post("/orders", response_model=OrderResponse, summary="创建订单")
async def create_order(
    order_data: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    创建会员卡购买订单

    - **product_id**: 会员卡ID
    - **order_type**: 订单类型（默认membership）
    """
    # 获取会员卡信息
    card = db.query(MembershipCard).filter(MembershipCard.id == order_data.product_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="会员卡不存在")

    if not card.is_active:
        raise HTTPException(status_code=400, detail="该会员卡已下架")

    # 生成订单号
    order_no = f"ORD{datetime.now().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:6].upper()}"

    # 创建订单
    order = Order(
        order_no=order_no,
        user_id=current_user.id,
        order_type=order_data.order_type,
        product_id=card.id,
        product_name=card.name,
        quantity=1,
        total_amount=int(card.price * 100),  # 转为分
        status="pending"
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    return order


@router.get("/orders", response_model=List[OrderResponse], summary="获取我的订单")
async def get_my_orders(
    status: str = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取当前用户的订单列表"""
    query = db.query(Order).filter(Order.user_id == current_user.id)

    if status:
        query = query.filter(Order.status == status)

    orders = query.order_by(Order.created_at.desc()).offset(skip).limit(limit).all()
    return orders


@router.get("/orders/{order_no}", response_model=OrderResponse, summary="获取订单详情")
async def get_order(
    order_no: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """获取订单详情"""
    order = db.query(Order).filter(
        Order.order_no == order_no,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")

    return order


# 模拟支付成功（实际应对接微信支付回调）
@router.post("/orders/{order_no}/pay-success", summary="支付成功回调（测试用）")
async def order_pay_success(
    order_no: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    模拟支付成功（仅用于测试）
    实际应用中应该是微信支付回调
    """
    order = db.query(Order).filter(
        Order.order_no == order_no,
        Order.user_id == current_user.id
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")

    if order.status == "paid":
        raise HTTPException(status_code=400, detail="订单已支付")

    # 获取会员卡信息
    card = db.query(MembershipCard).filter(MembershipCard.id == order.product_id).first()

    # 更新订单状态
    from datetime import datetime
    order.status = "paid"
    order.paid_amount = order.total_amount
    order.payment_method = "wechat"
    order.paid_at = datetime.utcnow()

    # 创建用户会员卡记录
    today = date.today()
    if card.card_type == MembershipType.COUNT:
        expire_date = today + timedelta(days=30)  # 次卡30天有效
        total_credits = card.credits
    else:
        expire_date = today + timedelta(days=card.duration_months * 30)
        total_credits = 999  # 时间卡无限次

    user_card = UserMembershipCard(
        user_id=current_user.id,
        card_id=card.id,
        card_name=card.name,
        card_type=card.card_type,
        total_credits=total_credits,
        used_credits=0,
        remaining_credits=total_credits,
        start_date=today,
        expire_date=expire_date,
        paid_amount=order.paid_amount,
        payment_method="wechat",
        transaction_id=f"TEST{uuid.uuid4().hex[:16].upper()}"
    )
    db.add(user_card)

    # 更新用户课时余额
    if card.card_type == MembershipType.COUNT:
        current_user.balance += card.credits
    else:
        current_user.balance += 999  # 时间卡给予大量课时

    # 更新用户会员等级
    current_user.membership_level = card.name

    db.commit()

    return {"message": "支付成功", "order_no": order_no}


# ========== 管理员接口 ==========

@router.post("/cards", response_model=MembershipCardResponse, summary="创建会员卡（管理员）")
async def create_membership_card(
    card_data: MembershipCardCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """创建新的会员卡产品（需要管理员权限）"""
    from app.models.user import UserRole

    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="无权限操作")

    card = MembershipCard(**card_data.model_dump())
    db.add(card)
    db.commit()
    db.refresh(card)

    benefits_list = []
    if card.benefits:
        try:
            benefits_list = json.loads(card.benefits)
        except:
            benefits_list = card.benefits.split(",")

    return MembershipCardResponse(
        id=card.id,
        name=card.name,
        description=card.description,
        card_type=card.card_type,
        price=card.price,
        original_price=card.original_price,
        credits=card.credits,
        duration_months=card.duration_months,
        benefits=card.benefits,
        color=card.color,
        is_active=card.is_active,
        sort_order=card.sort_order,
        created_at=card.created_at,
        benefits_list=benefits_list
    )


# 需要导入datetime
from datetime import datetime
