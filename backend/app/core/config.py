"""应用配置模块"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """应用配置"""

    # 应用信息
    APP_NAME: str = "Hi~燃舞舞 API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # 数据库 (默认使用 SQLite，生产环境可改为 MySQL)
    DATABASE_URL: str = "sqlite:///./hirandance.db"

    # JWT 认证
    SECRET_KEY: str = "your-super-secret-key-change-this"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7天

    # 微信小程序
    WECHAT_APP_ID: str = ""
    WECHAT_APP_SECRET: str = ""

    # 微信支付
    WECHAT_MCH_ID: str = ""
    WECHAT_API_KEY: str = ""
    WECHAT_NOTIFY_URL: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
