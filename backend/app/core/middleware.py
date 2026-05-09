"""中间件

- RequestIDMiddleware: 为每个请求生成 UUID 写入 request.state 与响应头 X-Request-ID
- AccessLogMiddleware: 简单结构化访问日志，含 request_id / 状态码 / 耗时
"""
import logging
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

logger = logging.getLogger("hirandance.access")


class RequestIDMiddleware(BaseHTTPMiddleware):
    """注入 X-Request-ID。复用客户端传入的值，否则生成新的。"""

    async def dispatch(self, request: Request, call_next):
        rid = request.headers.get("x-request-id") or uuid.uuid4().hex
        request.state.request_id = rid
        response: Response = await call_next(request)
        response.headers["X-Request-ID"] = rid
        return response


class AccessLogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start = time.perf_counter()
        try:
            response: Response = await call_next(request)
            elapsed_ms = (time.perf_counter() - start) * 1000
            logger.info(
                "%s %s -> %d (%.1fms) rid=%s",
                request.method,
                request.url.path,
                response.status_code,
                elapsed_ms,
                getattr(request.state, "request_id", "-"),
            )
            return response
        except Exception:
            elapsed_ms = (time.perf_counter() - start) * 1000
            logger.exception(
                "%s %s -> EXCEPTION (%.1fms) rid=%s",
                request.method,
                request.url.path,
                elapsed_ms,
                getattr(request.state, "request_id", "-"),
            )
            raise
