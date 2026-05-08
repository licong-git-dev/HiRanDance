"""API路由"""
from fastapi import APIRouter
from .auth import router as auth_router
from .courses import router as courses_router
from .bookings import router as bookings_router
from .membership import router as membership_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(courses_router)
api_router.include_router(bookings_router)
api_router.include_router(membership_router)
