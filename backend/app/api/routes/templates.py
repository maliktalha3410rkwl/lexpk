from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.template import DocumentTemplate
from app.schemas.template import (
    TemplateDetail,
    TemplatePreviewRequest,
    TemplatePreviewResponse,
    TemplateSummary,
)
from app.services.template_engine import (
    load_template_definitions,
    render_template_document,
    validate_form_data,
)

router = APIRouter(prefix="/templates", tags=["templates"])


async def ensure_templates_loaded(db: AsyncSession) -> None:
    existing = await db.execute(select(DocumentTemplate.slug))
    existing_slugs = set(existing.scalars().all())
    for item in load_template_definitions():
        if item["slug"] not in existing_slugs:
            db.add(
                DocumentTemplate(
                    slug=item["slug"],
                    category=item["category"],
                    title_en=item["title_en"],
                    title_ur=item["title_ur"],
                    description_en=item["description_en"],
                    description_ur=item["description_ur"],
                    version=1,
                    is_published=True,
                    definition=item,
                )
            )
    await db.commit()


@router.get("", response_model=list[TemplateSummary])
async def list_templates(
    db: Annotated[AsyncSession, Depends(get_db)],
    category: str | None = Query(default=None),
) -> list[TemplateSummary]:
    await ensure_templates_loaded(db)
    stmt = select(DocumentTemplate).where(DocumentTemplate.is_published.is_(True))
    if category:
        stmt = stmt.where(DocumentTemplate.category == category)
    stmt = stmt.order_by(DocumentTemplate.category.asc(), DocumentTemplate.title_en.asc())
    res = await db.execute(stmt)
    return [TemplateSummary.model_validate(t) for t in res.scalars().all()]


@router.get("/{slug}", response_model=TemplateDetail)
async def get_template(
    slug: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TemplateDetail:
    await ensure_templates_loaded(db)
    res = await db.execute(select(DocumentTemplate).where(DocumentTemplate.slug == slug))
    tpl = res.scalar_one_or_none()
    if tpl is None or not tpl.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    return TemplateDetail.model_validate(tpl)


@router.post("/{slug}/preview", response_model=TemplatePreviewResponse)
async def preview_template(
    slug: str,
    payload: TemplatePreviewRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TemplatePreviewResponse:
    await ensure_templates_loaded(db)
    res = await db.execute(select(DocumentTemplate).where(DocumentTemplate.slug == slug))
    tpl = res.scalar_one_or_none()
    if tpl is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    lang = "ur" if payload.language == "ur" else "en"
    errors = validate_form_data(tpl.definition, payload.form_data, lang)
    rendered = render_template_document(tpl.definition, payload.form_data, lang)
    reminder = tpl.definition.get(f"stamp_duty_reminder_{lang}", "")
    return TemplatePreviewResponse(
        rendered_content=rendered,
        validation_errors=errors,
        stamp_duty_reminder=reminder,
    )
