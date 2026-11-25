import json
import time
from collections.abc import AsyncGenerator
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.chat import ChatMessage, ChatSession
from app.models.document import Document
from app.models.user import User
from app.schemas.ai import (
    ChatMessagePublic,
    ChatSessionPublic,
    ContractReviewIssue,
    ContractReviewResponse,
    DraftClauseRequest,
    DraftClauseResponse,
    ExplainClauseRequest,
    ExplainClauseResponse,
    LawyerChatRequest,
    TranslateRequest,
    TranslateResponse,
)
from app.services.audit import record_ai_usage, record_audit
from app.services.doc_extractor import extract_text_from_upload
from app.services.groq_client import GroqService, get_groq_service
from app.services.knowledge_base import check_safety_refusal, load_glossary, retrieve_statutes

router = APIRouter(prefix="/ai", tags=["ai"])

NOT_ADVICE_EN = "General information only — not legal advice. Consult a licensed Pakistani advocate."
NOT_ADVICE_UR = "صرف عمومی معلومات — قانونی مشورہ نہیں۔ لائسنس یافتہ پاکستانی ایڈووکیٹ سے مشورہ کریں۔"


@router.get("/sessions", response_model=list[ChatSessionPublic])
async def list_chat_sessions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ChatSessionPublic]:
    res = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.updated_at.desc())
    )
    return [ChatSessionPublic.model_validate(s) for s in res.scalars().all()]


@router.get("/sessions/{session_id}/messages", response_model=list[ChatMessagePublic])
async def list_session_messages(
    session_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ChatMessagePublic]:
    sess_res = await db.execute(select(ChatSession).where(ChatSession.id == session_id))
    sess = sess_res.scalar_one_or_none()
    if sess is None or sess.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")

    msg_res = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
    )
    return [ChatMessagePublic.model_validate(m) for m in msg_res.scalars().all()]


@router.post("/lawyer/stream")
async def stream_ai_lawyer(
    payload: LawyerChatRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    groq: Annotated[GroqService, Depends(get_groq_service)],
) -> StreamingResponse:
    settings = get_settings()

    # Load or create chat session
    session: ChatSession | None = None
    if payload.session_id:
        res = await db.execute(select(ChatSession).where(ChatSession.id == payload.session_id))
        session = res.scalar_one_or_none()
        if session is not None and session.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    if session is None:
        session = ChatSession(
            user_id=current_user.id,
            title=payload.message[:60].strip(),
            language=payload.language,
            context_page=payload.context_page,
            context_document_id=payload.context_document_id,
        )
        db.add(session)
        await db.flush()

    user_msg = ChatMessage(
        session_id=session.id,
        role="user",
        content=payload.message,
        citations=[],
        is_ai_generated=False,
    )
    db.add(user_msg)
    await db.flush()

    # 1. Safety guardrail check
    refusal = check_safety_refusal(payload.message, payload.language)
    if refusal:
        assistant_msg = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=refusal,
            citations=[],
            is_ai_generated=True,
        )
        db.add(assistant_msg)
        await record_ai_usage(
            db,
            user_id=current_user.id,
            endpoint="ai.lawyer.stream",
            model=settings.GROQ_MODEL,
            prompt_text=payload.message,
            response_text=refusal,
            status="refused",
        )
        await db.commit()

        async def _refusal_stream() -> AsyncGenerator[str, None]:
            yield f"data: {json.dumps({'type': 'meta', 'session_id': session.id, 'citations': []})}\n\n"
            yield f"data: {json.dumps({'type': 'delta', 'content': refusal})}\n\n"
            yield f"data: {json.dumps({'type': 'done', 'is_ai_generated': True})}\n\n"

        return StreamingResponse(_refusal_stream(), media_type="text/event-stream")

    # 2. Retrieve relevant Pakistani statutes
    passages = retrieve_statutes(payload.message, top_k=3)
    citations = [
        {"act": p["act"], "section": p["section"], "title": p["title"]} for p in passages
    ]

    doc_context = ""
    if payload.context_document_id:
        doc_res = await db.execute(
            select(Document).where(
                Document.id == payload.context_document_id,
                Document.owner_id == current_user.id,
            )
        )
        doc = doc_res.scalar_one_or_none()
        if doc is not None:
            doc_context = (
                f"\nUser is currently viewing document '{doc.title}' ({doc.template_slug}, "
                f"lang={doc.language}). Excerpt:\n{doc.rendered_content[:1200]}"
            )

    kb_block = (
        "\n".join(
            f"- {p['act']} ({p['section']} - {p['title']}): {p['summary']}" for p in passages
        )
        if passages
        else "NO_RELEVANT_PASSAGES_RETRIEVED"
    )

    lang_instruction = (
        "Respond in clear, polite Urdu (اردو)."
        if payload.language == "ur"
        else "Respond in clear, concise English."
    )

    system_prompt = (
        "You are LexPK AI Lawyer, a legal information assistant for Pakistan. "
        f"{lang_instruction} "
        "Always state clearly that your response is general information, not legal advice, and "
        "offer to connect the user with a licensed Pakistani advocate. "
        "Ground your answer ONLY in the retrieved Pakistani statute passages below and cite the "
        "exact Act and Section number. If NO_RELEVANT_PASSAGES_RETRIEVED is shown and the question "
        "is about a specific statute not in the context, state clearly that no relevant statute "
        "passage was found in the curated knowledge base instead of guessing.\n\n"
        f"Retrieved Statutes:\n{kb_block}\n"
        f"Current Page: {payload.context_page or 'general'}{doc_context}"
    )

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": payload.message},
    ]

    async def _event_stream() -> AsyncGenerator[str, None]:
        yield f"data: {json.dumps({'type': 'meta', 'session_id': session.id, 'citations': citations})}\n\n"
        collected: list[str] = []
        start = time.perf_counter()
        status_label = "success"
        try:
            async for delta in groq.stream_chat_completion(messages):
                collected.append(delta)
                yield f"data: {json.dumps({'type': 'delta', 'content': delta})}\n\n"
        except Exception as exc:
            status_label = "error"
            fallback = (
                "AI service is currently unavailable. Please configure GROQ_API_KEY or try again shortly."
                if payload.language == "en"
                else "اے آئی سروس فی الحال دستیاب نہیں ہے۔ براہ کرم کچھ دیر بعد کوشش کریں۔"
            )
            collected.append(f"{fallback} ({exc})")
            yield f"data: {json.dumps({'type': 'delta', 'content': fallback})}\n\n"

        full_text = "".join(collected)
        latency_ms = int((time.perf_counter() - start) * 1000)

        db.add(
            ChatMessage(
                session_id=session.id,
                role="assistant",
                content=full_text,
                citations=citations,
                is_ai_generated=True,
            )
        )
        await record_ai_usage(
            db,
            user_id=current_user.id,
            endpoint="ai.lawyer.stream",
            model=settings.GROQ_MODEL,
            prompt_text=payload.message,
            response_text=full_text,
            prompt_tokens=max(len(payload.message.split()) * 2, 20),
            completion_tokens=max(len(full_text.split()) * 2, 10),
            latency_ms=latency_ms,
            status=status_label,
        )
        await record_audit(
            db,
            user_id=current_user.id,
            action="ai.lawyer_query",
            resource_type="chat_session",
            resource_id=session.id,
        )
        await db.commit()
        yield f"data: {json.dumps({'type': 'done', 'is_ai_generated': True})}\n\n"

    return StreamingResponse(_event_stream(), media_type="text/event-stream")


@router.post("/tools/draft-clause", response_model=DraftClauseResponse)
async def draft_clause(
    payload: DraftClauseRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    groq: Annotated[GroqService, Depends(get_groq_service)],
) -> DraftClauseResponse:
    refusal = check_safety_refusal(payload.description, "en")
    if refusal:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=refusal)

    prompt = (
        f"Draft a balanced legal clause for a Pakistani {payload.document_type} based on: "
        f"{payload.description}\n"
        'Return strict JSON with keys "clause_en" and "clause_ur".'
    )
    try:
        res = await groq.chat_completion(
            [
                {"role": "system", "content": "You are a Pakistani legal drafting assistant. Output JSON only."},
                {"role": "user", "content": prompt},
            ]
        )
        parsed = json.loads(res.content)
        clause_en = str(parsed.get("clause_en", res.content))
        clause_ur = str(parsed.get("clause_ur", ""))
        await record_ai_usage(
            db,
            user_id=current_user.id,
            endpoint="ai.tools.draft_clause",
            model=res.model,
            prompt_text=payload.description,
            response_text=res.content,
            prompt_tokens=res.prompt_tokens,
            completion_tokens=res.completion_tokens,
            total_tokens=res.total_tokens,
            latency_ms=res.latency_ms,
        )
        await db.commit()
    except json.JSONDecodeError:
        clause_en = res.content
        clause_ur = ""
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    return DraftClauseResponse(clause_en=clause_en, clause_ur=clause_ur, disclaimer=NOT_ADVICE_EN)


@router.post("/tools/explain", response_model=ExplainClauseResponse)
async def explain_clause(
    payload: ExplainClauseRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    groq: Annotated[GroqService, Depends(get_groq_service)],
) -> ExplainClauseResponse:
    lang_name = "simple Urdu (اردو)" if payload.target_language == "ur" else "plain English"
    try:
        res = await groq.chat_completion(
            [
                {
                    "role": "system",
                    "content": f"Explain the Pakistani legal clause in {lang_name} clearly for a layperson.",
                },
                {"role": "user", "content": payload.clause_text},
            ]
        )
        await record_ai_usage(
            db,
            user_id=current_user.id,
            endpoint="ai.tools.explain",
            model=res.model,
            prompt_text=payload.clause_text[:500],
            response_text=res.content,
            prompt_tokens=res.prompt_tokens,
            completion_tokens=res.completion_tokens,
            total_tokens=res.total_tokens,
            latency_ms=res.latency_ms,
        )
        await db.commit()
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    disclaimer = NOT_ADVICE_UR if payload.target_language == "ur" else NOT_ADVICE_EN
    return ExplainClauseResponse(explanation=res.content, disclaimer=disclaimer)


@router.post("/tools/review", response_model=ContractReviewResponse)
async def review_contract(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    groq: Annotated[GroqService, Depends(get_groq_service)],
    file: Annotated[UploadFile, File()],
    language: Annotated[str, Form()] = "en",
) -> ContractReviewResponse:
    raw = await file.read()
    try:
        extracted = extract_text_from_upload(file.filename or "document.txt", raw)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if not extracted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract readable text from the uploaded file.",
        )

    excerpt = extracted[:6000]
    try:
        res = await groq.chat_completion(
            [
                {
                    "role": "system",
                    "content": (
                        "Review this Pakistani contract excerpt for missing clauses, one-sided terms, "
                        "and unclear amounts or dates. Return strict JSON with keys 'summary' (string) "
                        "and 'issues' (array of {severity, issue, suggested_fix})."
                    ),
                },
                {"role": "user", "content": excerpt},
            ]
        )
        parsed = json.loads(res.content)
        issues = [
            ContractReviewIssue(
                severity=str(i.get("severity", "medium")),
                issue=str(i.get("issue", "")),
                suggested_fix=str(i.get("suggested_fix", "")),
            )
            for i in parsed.get("issues", [])
        ]
        summary = str(parsed.get("summary", "Review complete."))
        await record_ai_usage(
            db,
            user_id=current_user.id,
            endpoint="ai.tools.review",
            model=res.model,
            prompt_text=f"Contract review: {file.filename}",
            response_text=res.content,
            prompt_tokens=res.prompt_tokens,
            completion_tokens=res.completion_tokens,
            total_tokens=res.total_tokens,
            latency_ms=res.latency_ms,
        )
        await db.commit()
    except json.JSONDecodeError:
        summary = res.content
        issues = []
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    disclaimer = NOT_ADVICE_UR if language == "ur" else NOT_ADVICE_EN
    return ContractReviewResponse(
        summary=summary,
        issues=issues,
        extracted_chars=len(extracted),
        disclaimer=disclaimer,
    )


@router.post("/tools/translate", response_model=TranslateResponse)
async def translate_with_glossary(
    payload: TranslateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    groq: Annotated[GroqService, Depends(get_groq_service)],
) -> TranslateResponse:
    glossary = load_glossary()
    matched = {
        en: ur
        for en, ur in glossary.items()
        if en.lower() in payload.text.lower() or ur in payload.text
    }
    glossary_prompt = ", ".join(f"{k} = {v}" for k, v in matched.items()) or "Use standard Pakistani legal terms."
    direction = "English to Urdu" if payload.target_language == "ur" else "Urdu to English"

    try:
        res = await groq.chat_completion(
            [
                {
                    "role": "system",
                    "content": (
                        f"Translate this Pakistani legal text from {direction}. "
                        f"Keep defined terms consistent using this glossary: {glossary_prompt}"
                    ),
                },
                {"role": "user", "content": payload.text},
            ]
        )
        await record_ai_usage(
            db,
            user_id=current_user.id,
            endpoint="ai.tools.translate",
            model=res.model,
            prompt_text=payload.text[:500],
            response_text=res.content,
            prompt_tokens=res.prompt_tokens,
            completion_tokens=res.completion_tokens,
            total_tokens=res.total_tokens,
            latency_ms=res.latency_ms,
        )
        await db.commit()
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    return TranslateResponse(translated_text=res.content, glossary_terms_used=matched)
