from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class LoginIn(BaseModel):
    password: str


class ProfileIn(BaseModel):
    label: str = Field(min_length=1, max_length=80)


class PasswordIn(BaseModel):
    label: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=6)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    label: str
    is_admin: bool


class PasswordOut(UserOut):
    created_at: datetime
