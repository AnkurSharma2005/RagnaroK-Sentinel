"""Pydantic schemas for authentication request payloads."""
from pydantic import BaseModel, Field


class UserAuth(BaseModel):
    username: str = Field(..., min_length=3, description="Username of the user")
    password: str = Field(..., min_length=4, description="Password of the user")
    role: str = Field("user", description="Department role (e.g. user, admin, compliance, ops)")
