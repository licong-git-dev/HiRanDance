"""认证API路由"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user
from app.models.user import User
from app.schemas.user import WechatLoginRequest, TokenResponse, UserResponse, UserBriefResponse
from app.services.wechat import wechat_service

router = APIRouter(prefix="/auth", tags=["认证"])


@router.post("/wechat-login", response_model=TokenResponse, summary="微信登录")
async def wechat_login(request: WechatLoginRequest, db: Session = Depends(get_db)):
    """
    微信小程序登录

    - **code**: 微信登录code（wx.login获取）
    - **nickname**: 用户昵称（可选）
    - **avatar**: 用户头像（可选）
    """
    try:
        # 调用微信API获取openid
        wechat_result = await wechat_service.code2session(request.code)
        openid = wechat_result.get("openid")
        unionid = wechat_result.get("unionid")

        if not openid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="获取openid失败"
            )

        # 查找或创建用户
        user = db.query(User).filter(User.openid == openid).first()

        if not user:
            # 创建新用户
            user = User(
                openid=openid,
                unionid=unionid,
                nickname=request.nickname or "舞者",
                avatar=request.avatar or ""
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            # 更新用户信息
            if request.nickname:
                user.nickname = request.nickname
            if request.avatar:
                user.avatar = request.avatar
            user.last_login_at = datetime.utcnow()
            db.commit()
            db.refresh(user)

        # 生成JWT令牌
        access_token = create_access_token(data={"sub": str(user.id)})

        return TokenResponse(
            access_token=access_token,
            user=UserBriefResponse(
                id=user.id,
                nickname=user.nickname,
                avatar=user.avatar,
                balance=user.balance,
                points=user.points,
                membership_level=user.membership_level
            )
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )


@router.get("/me", response_model=UserResponse, summary="获取当前用户信息")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """获取当前登录用户的详细信息"""
    return current_user


@router.put("/me", response_model=UserResponse, summary="更新用户信息")
async def update_user_info(
    nickname: str = None,
    avatar: str = None,
    phone: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """更新当前用户信息"""
    if nickname:
        current_user.nickname = nickname
    if avatar:
        current_user.avatar = avatar
    if phone:
        current_user.phone = phone

    db.commit()
    db.refresh(current_user)
    return current_user
