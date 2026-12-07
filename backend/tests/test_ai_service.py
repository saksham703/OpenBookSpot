"""AI concierge behavior tests."""
from __future__ import annotations

import pytest

from app.core.config import settings
from app.services import ai_service


@pytest.mark.asyncio
async def test_fallback_nudges_general_questions(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "ai_api_key", None)

    answer = await ai_service.answer("Who is the Prime Minister of India?")

    assert answer.reply
    assert answer.notice is not None
    assert "book" in answer.notice.lower()


@pytest.mark.asyncio
async def test_book_questions_do_not_receive_topic_nudge(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "ai_api_key", None)

    answer = await ai_service.answer("Recommend a hopeful fantasy book")

    assert answer.reply
    assert answer.notice is None


@pytest.mark.asyncio
async def test_provider_marker_is_removed_and_converted_to_notice(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class FakeResponse:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict[str, object]:
            return {
                "choices": [
                    {
                        "message": {
                            "content": (
                                "The third law is action and reaction.\n"
                                "[[OPENBOOKSPOT_BOOKS_NUDGE]]"
                            )
                        }
                    }
                ]
            }

    class FakeClient:
        def __init__(self, *, timeout: float) -> None:
            self.timeout = timeout

        async def __aenter__(self) -> FakeClient:
            return self

        async def __aexit__(self, *_args: object) -> None:
            return None

        async def post(
            self, _url: str, *, headers: dict[str, str], json: dict[str, object]
        ) -> FakeResponse:
            assert headers["Authorization"].startswith("Bearer ")
            assert json["model"]
            return FakeResponse()

    monkeypatch.setattr(settings, "ai_api_key", "test-provider-key")
    monkeypatch.setattr(ai_service.httpx, "AsyncClient", FakeClient)

    answer = await ai_service.answer("What is Newton's third law?")

    assert answer.reply == "The third law is action and reaction."
    assert answer.notice is not None
    assert "marker" not in answer.reply.lower()
