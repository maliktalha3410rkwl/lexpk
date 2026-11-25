from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class UserAiUsageSummary(BaseModel):
    user_id: str | None
    email: str | None
    requests: int
    total_tokens: int
    estimated_cost_usd: float


class AdminMetricsResponse(BaseModel):
    total_users: int
    total_documents: int
    total_templates: int
    total_ai_requests: int
    total_ai_tokens: int
    total_estimated_cost_usd: float
    ai_usage_by_user: list[UserAiUsageSummary]


class AdminTemplateUpdate(BaseModel):
    is_published: bool | None = None
    bump_version: bool = False


class AuditLogPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str | None
    action: str
    resource_type: str
    resource_id: str | None
    metadata_json: dict[str, Any]
    ip_address: str | None
    created_at: datetime


class AiUsageLogPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str | None
    endpoint: str
    model: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: float
    latency_ms: int
    status: str
    created_at: datetime
