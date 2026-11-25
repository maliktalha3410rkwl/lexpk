from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.routes.templates import ensure_templates_loaded
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.document import Document, DocumentVersion
from app.models.template import DocumentTemplate
from app.models.user import User, UserRole
from app.schemas.document import (
    DocumentCreate,
    DocumentPublic,
    DocumentUpdate,
    DocumentVersionPublic,
)
from app.services.audit import record_audit
from app.services.export_docx import generate_docx_bytes
from app.services.export_pdf import generate_pdf_bytes
from app.services.template_engine import render_template_document

router = APIRouter(prefix="/documents", tags=["documents"])


async def _get_owned_document(db: AsyncSession, doc_id: str, user: User) -> Document:
    res = await db.execute(select(Document).where(Document.id == doc_id))
    doc = res.scalar_one_or_none()
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    if doc.owner_id != user.id and user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    return doc


@router.get("", response_model=list[DocumentPublic])
async def list_documents(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[DocumentPublic]:
    res = await db.execute(
        select(Document)
        .where(Document.owner_id == current_user.id)
        .order_by(Document.updated_at.desc())
    )
    return [DocumentPublic.model_validate(d) for d in res.scalars().all()]


@router.post("", response_model=DocumentPublic, status_code=status.HTTP_201_CREATED)
async def create_document(
    payload: DocumentCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DocumentPublic:
    await ensure_templates_loaded(db)
    tpl_res = await db.execute(
        select(DocumentTemplate).where(DocumentTemplate.slug == payload.template_slug)
    )
    tpl = tpl_res.scalar_one_or_none()
    if tpl is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    rendered = payload.rendered_content
    if rendered is None:
        rendered = render_template_document(tpl.definition, payload.form_data, payload.language)

    doc = Document(
        owner_id=current_user.id,
        template_slug=payload.template_slug,
        title=payload.title.strip(),
        language=payload.language,
        status="draft",
        form_data=payload.form_data,
        rendered_content=rendered,
        current_version=1,
    )
    db.add(doc)
    await db.flush()

    db.add(
        DocumentVersion(
            document_id=doc.id,
            version_number=1,
            form_data=payload.form_data,
            rendered_content=rendered,
            change_note="Initial draft",
            created_by_id=current_user.id,
        )
    )
    await record_audit(
        db,
        user_id=current_user.id,
        action="document.create",
        resource_type="document",
        resource_id=doc.id,
        metadata={"template_slug": doc.template_slug, "language": doc.language},
    )
    await db.commit()
    await db.refresh(doc)
    return DocumentPublic.model_validate(doc)


@router.get("/{doc_id}", response_model=DocumentPublic)
async def get_document(
    doc_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DocumentPublic:
    doc = await _get_owned_document(db, doc_id, current_user)
    return DocumentPublic.model_validate(doc)


@router.patch("/{doc_id}", response_model=DocumentPublic)
async def update_document(
    doc_id: str,
    payload: DocumentUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DocumentPublic:
    doc = await _get_owned_document(db, doc_id, current_user)

    if payload.title is not None:
        doc.title = payload.title.strip()
    if payload.language is not None:
        doc.language = payload.language
    if payload.status is not None:
        doc.status = payload.status
    if payload.form_data is not None:
        doc.form_data = payload.form_data
    if payload.rendered_content is not None:
        doc.rendered_content = payload.rendered_content

    if payload.create_version or payload.status == "final":
        doc.current_version += 1
        db.add(
            DocumentVersion(
                document_id=doc.id,
                version_number=doc.current_version,
                form_data=doc.form_data,
                rendered_content=doc.rendered_content,
                change_note=payload.change_note,
                created_by_id=current_user.id,
            )
        )

    await record_audit(
        db,
        user_id=current_user.id,
        action="document.update",
        resource_type="document",
        resource_id=doc.id,
        metadata={"version": doc.current_version, "status": doc.status},
    )
    await db.commit()
    await db.refresh(doc)
    return DocumentPublic.model_validate(doc)


@router.get("/{doc_id}/versions", response_model=list[DocumentVersionPublic])
async def list_document_versions(
    doc_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[DocumentVersionPublic]:
    await _get_owned_document(db, doc_id, current_user)
    res = await db.execute(
        select(DocumentVersion)
        .where(DocumentVersion.document_id == doc_id)
        .order_by(DocumentVersion.version_number.desc())
    )
    return [DocumentVersionPublic.model_validate(v) for v in res.scalars().all()]


@router.get("/{doc_id}/export/docx")
async def export_document_docx(
    doc_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    doc = await _get_owned_document(db, doc_id, current_user)
    data = generate_docx_bytes(doc.title, doc.rendered_content, doc.language)
    await record_audit(
        db,
        user_id=current_user.id,
        action="document.export_docx",
        resource_type="document",
        resource_id=doc.id,
    )
    await db.commit()
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{doc.template_slug}.docx"'},
    )


@router.get("/{doc_id}/export/pdf")
async def export_document_pdf(
    doc_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    doc = await _get_owned_document(db, doc_id, current_user)
    try:
        data = generate_pdf_bytes(doc.title, doc.rendered_content, doc.language)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc

    await record_audit(
        db,
        user_id=current_user.id,
        action="document.export_pdf",
        resource_type="document",
        resource_id=doc.id,
    )
    await db.commit()
    return Response(
        content=data,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{doc.template_slug}.pdf"'},
    )


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    doc_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    doc = await _get_owned_document(db, doc_id, current_user)
    await record_audit(
        db,
        user_id=current_user.id,
        action="document.delete",
        resource_type="document",
        resource_id=doc.id,
    )
    await db.delete(doc)
    await db.commit()
