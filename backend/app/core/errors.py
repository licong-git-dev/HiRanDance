"""统一错误响应

所有 4xx / 5xx 响应都返回相同的 JSON 结构，方便客户端解析：

    {
        "code": "NOT_FOUND",          # 业务错误码（字符串，便于前端 switch）
        "message": "课程不存在",       # 给用户看的中文提示
        "request_id": "uuid"          # 用于日志关联（由 RequestIDMiddleware 注入）
    }
"""
from typing import Any, Optional

from fastapi import Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


# HTTP status -> 业务错误码 默认映射
_DEFAULT_CODE_MAP = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "CONFLICT",
    422: "VALIDATION_ERROR",
    429: "RATE_LIMITED",
    500: "INTERNAL_ERROR",
    503: "SERVICE_UNAVAILABLE",
}


def error_payload(
    message: str,
    code: Optional[str] = None,
    status_code: int = 500,
    request_id: Optional[str] = None,
    extra: Optional[dict] = None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "code": code or _DEFAULT_CODE_MAP.get(status_code, "ERROR"),
        "message": message,
    }
    if request_id:
        payload["request_id"] = request_id
    if extra:
        payload["details"] = extra
    return payload


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(
            message=str(exc.detail),
            status_code=exc.status_code,
            request_id=request_id,
        ),
        headers={"X-Request-ID": request_id} if request_id else None,
    )


async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=error_payload(
            message="请求参数错误",
            status_code=422,
            request_id=request_id,
            extra={"errors": exc.errors()},
        ),
        headers={"X-Request-ID": request_id} if request_id else None,
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=error_payload(
            message="服务器内部错误，请稍后重试",
            status_code=500,
            request_id=request_id,
        ),
        headers={"X-Request-ID": request_id} if request_id else None,
    )
