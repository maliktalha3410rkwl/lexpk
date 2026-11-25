from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class DocumentCreate(BaseModel):
    template_slug: str
    title: str = Field(min_length=1, max_length=255)
    language: str = Field(default="en", pattern="^(en|ur)$")
    form_data: dict[str, Any] = Field(default_factory=dict)
    rendered_content: str | None = None


class DocumentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    language: str | None = Field(default=None, pattern="^(en|ur)$")
    status: str | None = Field(default=None, pattern="^(draft|final)$")
    form_data: dict[str, Any] | None = None
    rendered_content: str | None = None
    create_version: bool = False
    change_note: str = "Updated document"


class DocumentVersionPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    version_number: int
    form_data: dict[str, Any]
    rendered_content: str
    change_note: str
    created_by_id: str
    created_at: datetime


class DocumentPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    owner_id: str
    template_slug: str
    title: str
    language: str
    status: str
    form_data: dict[str, Any]
    rendered_content: str
    current_version: int
    created_at: datetime
    updated_at: datetime
