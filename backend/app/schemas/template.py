from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class TemplateSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    category: str
    title_en: str
    title_ur: str
    description_en: str
    description_ur: str
    version: int
    is_published: bool
    updated_at: datetime


class TemplateDetail(TemplateSummary):
    definition: dict[str, Any]


class TemplatePreviewRequest(BaseModel):
    language: str = "en"
    form_data: dict[str, Any] = {}


class TemplatePreviewResponse(BaseModel):
    rendered_content: str
    validation_errors: dict[str, str]
    stamp_duty_reminder: str
