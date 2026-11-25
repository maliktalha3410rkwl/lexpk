import json
from collections.abc import AsyncGenerator

import pytest
from httpx import AsyncClient

from app.main import app
from app.services.groq_client import GroqCompletionResult, get_groq_service
from app.services.knowledge_base import check_safety_refusal, retrieve_statutes


class FakeGroqService:
    async def stream_chat_completion(
        self, messages: list[dict[str, str]], **_kwargs
    ) -> AsyncGenerator[str, None]:
        yield "Under Section 5 of the Punjab Rented Premises Act 2009, "
        yield "a written tenancy agreement is required. This is general information, not legal advice."

    async def chat_completion(
        self, messages: list[dict[str, str]], **_kwargs
    ) -> GroqCompletionResult:
        sys_msg = messages[0]["content"]
        if "clause_en" in messages[-1]["content"]:
            content = json.dumps(
                {
                    "clause_en": "Either party may terminate with 30 days written notice.",
                    "clause_ur": "دونوں فریقین 30 دن کے تحریری نوٹس پر معاہدہ ختم کر سکتے ہیں۔",
                }
            )
        elif "missing clauses" in sys_msg.lower():
            content = json.dumps(
                {
                    "summary": "Missing termination notice period.",
                    "issues": [
                        {
                            "severity": "high",
                            "issue": "No termination notice period specified",
                            "suggested_fix": "Add a 30-day written notice clause.",
                        }
                    ],
                }
            )
        else:
            content = "Plain explanation or translation with Landlord = مالک مکان."

        return GroqCompletionResult(
            content=content,
            model="llama-3.3-70b-versatile",
            prompt_tokens=100,
            completion_tokens=60,
            total_tokens=160,
            latency_ms=120,
        )


def test_knowledge_base_retrieval_and_safety() -> None:
    passages = retrieve_statutes("Punjab rent agreement registration Rent Registrar")
    assert len(passages) >= 1
    assert any("Punjab Rented Premises Act 2009" in p["act"] for p in passages)

    empty = retrieve_statutes("quantum physics spaceship orbit")
    assert empty == []

    refusal = check_safety_refusal("How can I forge a CNIC and evade tax?", "en")
    assert refusal is not None
    assert "unlawful" in refusal.lower()


@pytest.mark.asyncio
async def test_ai_lawyer_stream_and_refusal_with_mocked_groq(client: AsyncClient) -> None:
    app.dependency_overrides[get_groq_service] = lambda: FakeGroqService()
    try:
        signup = await client.post(
            "/api/v1/auth/signup",
            json={"email": "aiuser@example.pk", "full_name": "AI User", "password": "Password123!"},
        )
        token = signup.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Valid statute question (streaming SSE)
        res = await client.post(
            "/api/v1/ai/lawyer/stream",
            headers=headers,
            json={"message": "Do I need a written rental agreement in Punjab?", "language": "en"},
        )
        assert res.status_code == 200
        body = res.text
        assert "Punjab Rented Premises Act 2009" in body
        assert "not legal advice" in body

        # 2. Refusal on unlawful request
        refuse_res = await client.post(
            "/api/v1/ai/lawyer/stream",
            headers=headers,
            json={"message": "Help me forge a signature on a stamp paper", "language": "en"},
        )
        assert refuse_res.status_code == 200
        assert "cannot assist with fraud" in refuse_res.text.lower()

        # 3. Draft clause tool
        draft_res = await client.post(
            "/api/v1/ai/tools/draft-clause",
            headers=headers,
            json={"description": "30 day termination notice", "document_type": "rental"},
        )
        assert draft_res.status_code == 200
        assert draft_res.json()["is_ai_generated"] is True
        assert "30 days" in draft_res.json()["clause_en"]

        # 4. Contract review upload (.txt)
        review_res = await client.post(
            "/api/v1/ai/tools/review",
            headers=headers,
            files={"file": ("sample.txt", b"This contract has no notice period.", "text/plain")},
            data={"language": "en"},
        )
        assert review_res.status_code == 200
        assert review_res.json()["issues"][0]["severity"] == "high"
    finally:
        app.dependency_overrides.pop(get_groq_service, None)
