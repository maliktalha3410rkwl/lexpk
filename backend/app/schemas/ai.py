from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class LawyerChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    session_id: str | None = None
    language: str = Field(default="en", pattern="^(en|ur)$")
    context_page: str | None = None
    context_document_id: str | None = None


class ChatMessagePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    role: str
    content: str
    citations: list[dict[str, Any]]
    is_ai_generated: bool
    created_at: datetime


class ChatSessionPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    language: str
    context_page: str | None
    context_document_id: str | None
    updated_at: datetime


class DraftClauseRequest(BaseModel):
    description: str = Field(min_length=3, max_length=2000)
    document_type: str = "contract"


class DraftClauseResponse(BaseModel):
    clause_en: str
    clause_ur: str
    is_ai_generated: bool = True
    disclaimer: str


class ExplainClauseRequest(BaseModel):
    clause_text: str = Field(min_length=5, max_length=6000)
    target_language: str = Field(default="en", pattern="^(en|ur)$")


class ExplainClauseResponse(BaseModel):
    explanation: str
    is_ai_generated: bool = True
    disclaimer: str


class TranslateRequest(BaseModel):
    text: str = Field(min_length=2, max_length=8000)
    source_language: str = Field(default="en", pattern="^(en|ur)$")
    target_language: str = Field(default="ur", pattern="^(en|ur)$")


class TranslateResponse(BaseModel):
    translated_text: str
    glossary_terms_used: dict[str, str]
    is_ai_generated: bool = True


class ContractReviewIssue(BaseModel):
    severity: str
    issue: str
    suggested_fix: str


class ContractReviewResponse(BaseModel):
    summary: str
    issues: list[ContractReviewIssue]
    extracted_chars: int
    is_ai_generated: bool = True
    disclaimer: str
