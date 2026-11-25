import asyncio
import logging
import time
from collections.abc import AsyncGenerator
from dataclasses import dataclass

from openai import APIConnectionError, APIStatusError, APITimeoutError, AsyncOpenAI

from app.core.config import get_settings

logger = logging.getLogger("lexpk.groq")


@dataclass
class GroqCompletionResult:
    content: str
    model: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    latency_ms: int


class GroqService:
    """Wrapper around Groq's OpenAI-compatible chat completions endpoint."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def _client(self) -> AsyncOpenAI:
        if not self.settings.GROQ_API_KEY:
            raise RuntimeError("GROQ_API_KEY is not configured on the server.")
        return AsyncOpenAI(
            api_key=self.settings.GROQ_API_KEY,
            base_url=self.settings.GROQ_BASE_URL,
            timeout=self.settings.GROQ_TIMEOUT_SECONDS,
        )

    async def chat_completion(
        self,
        messages: list[dict[str, str]],
        *,
        temperature: float = 0.2,
        max_tokens: int | None = None,
    ) -> GroqCompletionResult:
        client = self._client()
        cap = min(max_tokens or self.settings.GROQ_MAX_TOKENS, self.settings.GROQ_MAX_TOKENS)
        start = time.perf_counter()

        last_err: Exception | None = None
        for attempt in range(3):
            try:
                resp = await client.chat.completions.create(
                    model=self.settings.GROQ_MODEL,
                    messages=messages,  # type: ignore[arg-type]
                    temperature=temperature,
                    max_tokens=cap,
                )
                latency_ms = int((time.perf_counter() - start) * 1000)
                content = resp.choices[0].message.content or ""
                usage = resp.usage
                return GroqCompletionResult(
                    content=content,
                    model=resp.model or self.settings.GROQ_MODEL,
                    prompt_tokens=usage.prompt_tokens if usage else 0,
                    completion_tokens=usage.completion_tokens if usage else 0,
                    total_tokens=usage.total_tokens if usage else 0,
                    latency_ms=latency_ms,
                )
            except APIStatusError as exc:
                last_err = exc
                if exc.status_code in (429, 500, 502, 503, 504) and attempt < 2:
                    await asyncio.sleep(0.8 * (2**attempt))
                    continue
                logger.warning("Groq API status error: %s", exc.status_code)
                raise RuntimeError(f"AI service returned status {exc.status_code}") from exc
            except (APITimeoutError, APIConnectionError) as exc:
                last_err = exc
                if attempt < 2:
                    await asyncio.sleep(0.8 * (2**attempt))
                    continue
                logger.warning("Groq connection/timeout error")
                raise RuntimeError("AI service timed out or was unreachable") from exc

        raise RuntimeError(f"AI request failed after retries: {last_err}")

    async def stream_chat_completion(
        self,
        messages: list[dict[str, str]],
        *,
        temperature: float = 0.2,
        max_tokens: int | None = None,
    ) -> AsyncGenerator[str, None]:
        client = self._client()
        cap = min(max_tokens or self.settings.GROQ_MAX_TOKENS, self.settings.GROQ_MAX_TOKENS)
        for attempt in range(3):
            try:
                stream = await client.chat.completions.create(
                    model=self.settings.GROQ_MODEL,
                    messages=messages,  # type: ignore[arg-type]
                    temperature=temperature,
                    max_tokens=cap,
                    stream=True,
                )
                async for chunk in stream:  # type: ignore[union-attr]
                    delta = chunk.choices[0].delta.content if chunk.choices else None
                    if delta:
                        yield delta
                return
            except APIStatusError as exc:
                if exc.status_code in (429, 500, 502, 503, 504) and attempt < 2:
                    await asyncio.sleep(0.8 * (2**attempt))
                    continue
                raise RuntimeError(f"AI stream error ({exc.status_code})") from exc
            except (APITimeoutError, APIConnectionError) as exc:
                if attempt < 2:
                    await asyncio.sleep(0.8 * (2**attempt))
                    continue
                raise RuntimeError("AI stream timed out") from exc


def get_groq_service() -> GroqService:
    return GroqService()
