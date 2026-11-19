"""Discover models accessible to the configured backend Gemini API key."""

import asyncio
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.services.gemini import discover_available_models  # noqa: E402


async def main() -> None:
    models = await discover_available_models()
    if not models:
        print("No models were returned for this API key.")
        return
    for model in models:
        actions = ", ".join(model["supported_actions"]) or "No advertised actions"
        capability = "yes" if model["supports_generate_content"] else "no"
        print(
            f"{model['name']} | generateContent: {capability} | actions: {actions} | "
            f"input tokens: {model['input_token_limit']} | output tokens: {model['output_token_limit']}"
        )


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except Exception as exc:
        # The service maps API errors to safe messages; do not print exception details.
        from app.services.gemini import GeminiServiceError

        if isinstance(exc, GeminiServiceError):
            print(f"Model discovery failed: {exc.public_message}", file=sys.stderr)
        else:
            print(f"Model discovery failed ({type(exc).__name__}).", file=sys.stderr)
        raise SystemExit(1)
