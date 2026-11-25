from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.routes.templates import ensure_templates_loaded
from app.core.database import get_db
from app.core.deps import require_roles
from app.models.advocate import Advocate
from app.models.audit import AiUsageLog, AuditLog
from app.models.document import Document
from app.models.template import DocumentTemplate
from app.models.user import User, UserRole
from app.schemas.admin import (
    AdminMetricsResponse,
    AdminTemplateUpdate,
    AiUsageLogPublic,
    AuditLogPublic,
    UserAiUsageSummary,
)
from app.schemas.advocate import AdvocateCreate, AdvocatePublic
from app.schemas.template import TemplateSummary
from app.services.audit import record_audit

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_roles(UserRole.ADMIN))],
)


@router.get("/metrics", response_model=AdminMetricsResponse)
async def get_admin_metrics(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AdminMetricsResponse:
    users_count = (await db.execute(select(func.count(User.id)))).scalar_one()
    docs_count = (await db.execute(select(func.count(Document.id)))).scalar_one()
    tpls_count = (await db.execute(select(func.count(DocumentTemplate.id)))).scalar_one()

    ai_agg = (
        await db.execute(
            select(
                func.count(AiUsageLog.id),
                func.coalesce(func.sum(AiUsageLog.total_tokens), 0),
                func.coalesce(func.sum(AiUsageLog.estimated_cost_usd), 0.0),
            )
        )
    ).one()

    per_user_rows = (
        await db.execute(
            select(
                AiUsageLog.user_id,
                User.email,
                func.count(AiUsageLog.id),
                func.coalesce(func.sum(AiUsageLog.total_tokens), 0),
                func.coalesce(func.sum(AiUsageLog.estimated_cost_usd), 0.0),
            )
            .outerjoin(User, AiUsageLog.user_id == User.id)
            .group_by(AiUsageLog.user_id, User.email)
        )
    ).all()

    return AdminMetricsResponse(
        total_users=int(users_count),
        total_documents=int(docs_count),
        total_templates=int(tpls_count),
        total_ai_requests=int(ai_agg[0]),
        total_ai_tokens=int(ai_agg[1]),
        total_estimated_cost_usd=round(float(ai_agg[2]), 6),
        ai_usage_by_user=[
            UserAiUsageSummary(
                user_id=r[0],
                email=r[1],
                requests=int(r[2]),
                total_tokens=int(r[3]),
                estimated_cost_usd=round(float(r[4]), 6),
            )
            for r in per_user_rows
        ],
    )


@router.get("/templates", response_model=list[TemplateSummary])
async def admin_list_templates(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[TemplateSummary]:
    await ensure_templates_loaded(db)
    res = await db.execute(select(DocumentTemplate).order_by(DocumentTemplate.slug.asc()))
    return [TemplateSummary.model_validate(t) for t in res.scalars().all()]


@router.patch("/templates/{slug}", response_model=TemplateSummary)
async def admin_update_template(
    slug: str,
    payload: AdminTemplateUpdate,
    admin_user: Annotated[User, Depends(require_roles(UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TemplateSummary:
    res = await db.execute(select(DocumentTemplate).where(DocumentTemplate.slug == slug))
    tpl = res.scalar_one_or_none()
    if tpl is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    if payload.is_published is not None:
        tpl.is_published = payload.is_published
    if payload.bump_version:
        tpl.version += 1

    await record_audit(
        db,
        user_id=admin_user.id,
        action="admin.template_update",
        resource_type="template",
        resource_id=tpl.slug,
        metadata={"is_published": tpl.is_published, "version": tpl.version},
    )
    await db.commit()
    await db.refresh(tpl)
    return TemplateSummary.model_validate(tpl)


@router.get("/advocates", response_model=list[AdvocatePublic])
async def admin_list_advocates(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[AdvocatePublic]:
    res = await db.execute(select(Advocate).order_by(Advocate.created_at.desc()))
    return [AdvocatePublic.model_validate(a) for a in res.scalars().all()]


@router.post("/advocates", response_model=AdvocatePublic, status_code=status.HTTP_201_CREATED)
async def admin_create_advocate(
    payload: AdvocateCreate,
    admin_user: Annotated[User, Depends(require_roles(UserRole.ADMIN))],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AdvocatePublic:
    adv = Advocate(**payload.model_dump())
    db.add(adv)
    await db.flush()
    await record_audit(
        db,
        user_id=admin_user.id,
        action="admin.advocate_create",
        resource_type="advocate",
        resource_id=adv.id,
    )
    await db.commit()
    await db.refresh(adv)
    return AdvocatePublic.model_validate(adv)


@router.get("/audit-logs", response_model=list[AuditLogPublic])
async def admin_list_audit_logs(
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: int = Query(default=50, ge=1, le=200),
) -> list[AuditLogPublic]:
    res = await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit))
    return [AuditLogPublic.model_validate(x) for x in res.scalars().all()]


@router.get("/ai-usage", response_model=list[AiUsageLogPublic])
async def admin_list_ai_usage(
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: int = Query(default=50, ge=1, le=200),
) -> list[AiUsageLogPublic]:
    res = await db.execute(select(AiUsageLog).order_by(AiUsageLog.created_at.desc()).limit(limit))
    return [AiUsageLogPublic.model_validate(x) for x in res.scalars().all()]
