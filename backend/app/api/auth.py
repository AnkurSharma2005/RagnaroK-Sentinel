"""FastAPI Controller for Authentication routes."""
from fastapi import APIRouter, HTTPException, Response, status
from app.models.auth import UserAuth
from app.services.auth import login_user, register_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register")
def register(user: UserAuth, response: Response):
    """Registers a new user and sets a cookie on success."""
    res = register_user(user.username, user.password, user.role)
    if not res["success"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=res["message"]
        )
    # Set the JWT in response cookies
    response.set_cookie(
        key="access_token",
        value=res["token"],
        httponly=True,
        max_age=3600,
        samesite="lax",
    )
    return res


@router.post("/login")
def login(user: UserAuth, response: Response):
    """Logs in an existing user and sets a cookie on success."""
    res = login_user(user.username, user.password)
    if not res["success"]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=res["message"]
        )
    # Set the JWT in response cookies
    response.set_cookie(
        key="access_token",
        value=res["token"],
        httponly=True,
        max_age=3600,
        samesite="lax",
    )
    return res
