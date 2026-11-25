from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AdvocatePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    full_name: str
    bar_council_id: str
    city: str
    province: str
    specialties: list[str]
    languages: list[str]
    experience_years: int
    bio_en: str
    bio_ur: str
    consultation_fee_pkr: int
    contact_email: EmailStr
    is_verified: bool
    is_active: bool
    created_at: datetime


class AdvocateCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    bar_council_id: str = Field(min_length=3, max_length=80)
    city: str = Field(min_length=2, max_length=80)
    province: str = Field(min_length=2, max_length=80)
    specialties: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=lambda: ["en", "ur"])
    experience_years: int = Field(default=5, ge=1, le=60)
    bio_en: str = Field(min_length=10)
    bio_ur: str = Field(min_length=10)
    consultation_fee_pkr: int = Field(default=5000, ge=500)
    contact_email: EmailStr
    is_verified: bool = True


class HandoffRequest(BaseModel):
    advocate_id: str
    summary: str = Field(min_length=10, max_length=2000)


class HandoffResponse(BaseModel):
    status: str
    advocate_name: str
    message: str
