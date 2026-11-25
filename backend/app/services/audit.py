from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit import AiUsageLog, AuditLog


async def record_audit(
    db: AsyncSession,
    *,
    user_id: str | None,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    metadata: dict[str, Any] | None = None,
    ip_address: str | None = None,
) -> AuditLog:
    entry = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        metadata_json=metadata or {},
        ip_address=ip_address,
    )
    db.add(entry)
    await db.flush()
    return entry


def estimate_groq_cost_usd(prompt_tokens: int, completion_tokens: int) -> float:
    # Conservative blended estimate for Llama 3.3 70B on Groq (~$0.59/1M input, $0.79/1M output)
    return round((prompt_tokens * 0.59 + completion_tokens * 0.79) / 1_000_000, 6)


async def record_ai_usage(
    db: AsyncSession,
    *,
    user_id: str | None,
    endpoint: str,
    model: str,
    prompt_text: str,
    response_text: str,
    prompt_tokens: int = 0,
    completion_tokens: int = 0,
    total_tokens: int = 0,
    latency_ms: int = 0,
    status: str = "success",
) -> AiUsageLog:
    total = total_tokens or (prompt_tokens + completion_tokens)
    entry = AiUsageLog(
        user_id=user_id,
        endpoint=endpoint,
        model=model,
        prompt_text=prompt_text,
        response_text=response_text,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        total_tokens=total,
        estimated_cost_usd=estimate_groq_cost_usd(prompt_tokens, completion_tokens),
        latency_ms=latency_ms,
        status=status,
    )
    db.add(entry)
    await db.flush()
    return entry
