"""微信服务模块"""
import httpx
from typing import Optional, Dict, Any
from app.core.config import settings


class WechatService:
    """微信服务"""

    # 微信API地址
    CODE2SESSION_URL = "https://api.weixin.qq.com/sns/jscode2session"

    @classmethod
    async def code2session(cls, code: str) -> Dict[str, Any]:
        """
        通过code获取openid和session_key

        Args:
            code: 微信登录code

        Returns:
            {
                "openid": "xxx",
                "session_key": "xxx",
                "unionid": "xxx" (可选)
            }
        """
        params = {
            "appid": settings.WECHAT_APP_ID,
            "secret": settings.WECHAT_APP_SECRET,
            "js_code": code,
            "grant_type": "authorization_code"
        }

        async with httpx.AsyncClient() as client:
            response = await client.get(cls.CODE2SESSION_URL, params=params)
            result = response.json()

        if "errcode" in result and result["errcode"] != 0:
            raise Exception(f"微信登录失败: {result.get('errmsg', '未知错误')}")

        return result

    @classmethod
    async def get_phone_number(cls, code: str) -> Optional[str]:
        """
        获取用户手机号（需要用户授权）

        Args:
            code: 手机号获取code

        Returns:
            手机号字符串
        """
        # 首先获取 access_token
        token_url = "https://api.weixin.qq.com/cgi-bin/token"
        params = {
            "grant_type": "client_credential",
            "appid": settings.WECHAT_APP_ID,
            "secret": settings.WECHAT_APP_SECRET
        }

        async with httpx.AsyncClient() as client:
            response = await client.get(token_url, params=params)
            token_result = response.json()

        if "access_token" not in token_result:
            raise Exception("获取access_token失败")

        access_token = token_result["access_token"]

        # 获取手机号
        phone_url = f"https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token={access_token}"

        async with httpx.AsyncClient() as client:
            response = await client.post(phone_url, json={"code": code})
            phone_result = response.json()

        if phone_result.get("errcode", 0) != 0:
            raise Exception(f"获取手机号失败: {phone_result.get('errmsg', '未知错误')}")

        phone_info = phone_result.get("phone_info", {})
        return phone_info.get("phoneNumber")


wechat_service = WechatService()
