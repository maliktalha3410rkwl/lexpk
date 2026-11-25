from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.advocate import Advocate
from app.models.user import User
from app.schemas.advocate import AdvocatePublic, HandoffRequest, HandoffResponse
from app.services.audit import record_audit

router = APIRouter(prefix="/advocates", tags=["advocates"])


@router.get("", response_model=list[AdvocatePublic])
async def list_verified_advocates(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[AdvocatePublic]:
    res = await db.execute(
        select(Advocate)
        .where(Advocate.is_active.is_(True), Advocate.is_verified.is_(True))
        .order_by(Advocate.experience_years.desc())
    )
    return [AdvocatePublic.model_validate(a) for a in res.scalars().all()]


@router.post("/handoff", response_model=HandoffResponse)
async def request_advocate_handoff(
    payload: HandoffRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> HandoffResponse:
    res = await db.execute(select(Advocate).where(Advocate.id == payload.advocate_id))
    advocate = res.scalar_one_or_none()
    if advocate is None or not advocate.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Advocate not found")

    await record_audit(
        db,
        user_id=current_user.id,
        action="advocate.handoff_requested",
        resource_type="advocate",
        resource_id=advocate.id,
        metadata={"summary_length": len(payload.summary)},
    )
    await db.commit()
    return HandoffResponse(
        status="queued",
        advocate_name=advocate.full_name,
        message=(
            f"Your consultation request has been logged for {advocate.full_name} "
            f"({advocate.city}). Their chambers will reach out via {current_user.email}."
        ),
    )
