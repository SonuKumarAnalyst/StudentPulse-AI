# Gemini model discovery

Models were listed for the configured backend key through the official `google-genai` async SDK model listing API on 2026-11-19. A model is marked capable below only when the API advertised `generateContent`. Token limits and actions are account/API metadata, not a service-level guarantee. Re-run `backend/scripts/list_gemini_models.py` for current availability.

| Model name | `generateContent` | Advertised limits (input / output tokens) | Notes / limitations |
|---|---:|---:|---|
| `gemini-2.5-flash` | Yes | 1,048,576 / 65,536 | General-purpose generation. |
| `gemini-2.5-pro` | Yes | 1,048,576 / 65,536 | Higher-capability Pro model; likely slower/costlier than Flash. |
| `gemma-4-26b-a4b-it` | Yes | 262,144 / 32,768 | Gemma instruction model; fewer advertised actions. |
| `gemma-4-31b-it` | Yes | 262,144 / 32,768 | Gemma instruction model; fewer advertised actions. |
| `gemini-2.5-flash-lite` | Yes | 1,048,576 / 65,536 | Lightweight general-purpose generation. |
| `gemini-2.5-flash-image` | Yes | 32,768 / 32,768 | Image-capable model; smaller advertised input window. |
| `gemini-3.1-flash-lite` | Yes | 1,048,576 / 65,536 | Lightweight general-purpose generation. |
| `gemini-3-pro-image` | Yes | 131,072 / 32,768 | Image-focused model. |
| `gemini-3.1-flash-image` | Yes | 65,536 / 65,536 | Image-capable model. |
| `gemini-3.1-flash-lite-image` | Yes | 65,536 / 65,536 | Image-capable lightweight model. |
| `gemini-nano-banana-2.1` | Yes | 65,536 / 65,536 | Image-generation-oriented model. |
| `gemini-3.5-flash` | Yes | 1,048,576 / 65,536 | General-purpose generation. |
| `gemini-3.5-flash-lite` | Yes | 1,048,576 / 65,536 | Selected: fast/lightweight and successfully tested with a real structured JSON request. |
| `gemini-omni-flash-preview` | Yes | 131,072 / 65,536 | Preview model; behavior and availability may change. |
| `gemini-3.6-flash` | Yes | 1,048,576 / 65,536 | General-purpose generation. |
| `gemini-3.7-flash` | Yes | 1,048,576 / 65,536 | General-purpose generation. |
| `gemini-3.8-flash` | Yes | 1,048,576 / 65,536 | One real request received HTTP 503 high demand during discovery checks; not selected. |
| `gemini-4-argon` | Yes | 1,048,576 / 32,768 | Advertised with fewer actions than the selected model. |
| `gemini-4-carbon` | Yes | 1,048,576 / 32,768 | Advertised with fewer actions than the selected model. |
| `gemini-4-hydrogen` | Yes | 1,048,576 / 65,536 | Advertised with fewer actions than the selected model. |
| `gemini-4-neon` | Yes | 1,048,576 / 65,536 | Advertised with fewer actions than the selected model. |
| `antigravity-preview-05-2026` | Yes | 1,048,576 / 65,536 | Preview model; fewer advertised actions. |
| `antigravity-preview-09-2026` | Yes | 1,048,576 / 65,536 | Preview model; fewer advertised actions. |
| `antigravity-preview-latest` | Yes | 1,048,576 / 65,536 | Preview model; fewer advertised actions. |
| `deep-research-max-preview-04-2026` | Yes | 1,048,576 / 65,536 | Research-preview model; not selected for short interactive calls. |
| `deep-research-preview-04-2026` | Yes | 1,048,576 / 65,536 | Research-preview model; not selected for short interactive calls. |
| `deep-research-pro-preview-12-2025` | Yes | 1,048,576 / 65,536 | Research-preview model; not selected for short interactive calls. |
| `gemini-embedding-001` | No | 2,048 / 1 | Embedding-only actions; cannot serve this generation workflow. |
| `gemini-embedding-2` | No | 8,192 / 1 | Embedding-only actions; cannot serve this generation workflow. |

The application defaults to `gemini-3.5-flash-lite`, configurable with `GEMINI_MODEL`. Discovery confirms advertised capability, not guaranteed uptime, quota, latency, structured-output behavior for every prompt, or billing. Requests use a timeout and validated structured output; failures are returned without provider internals. The exact configured API key is never included in this report or this document.

## KIET rebrand task: current live verification (2026-11-19)

- With the backend launched from the project root using `backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload`, settings load from the absolute `D:\StudentPulse-AI\backend\.env` path. The key is present in runtime configuration; this document intentionally does not record it.
- No `GOOGLE_API_KEY` duplicate or Vertex AI setting was present in the backend environment. The service creates the official `google-genai` client with the configured key explicitly, which uses the Gemini Developer API path.
- The configured `gemini-3.5-flash-lite` was listed with `generateContent`, and a live plain-text request returned HTTP 200. A live small `StudentAnalysisResponse` structured request also returned HTTP 200. A live authenticated analysis endpoint returned 200 once using the explicitly identified fictional demo account in an isolated temporary SQLite database.
- The first live Career Roadmap request returned HTTP 400. Google's error identified the generated roadmap response schema as too complex (“too many states for serving”). The nested application response model combined long property names with many nested array bounds, numeric bounds, and string length constraints. This was a request-schema compatibility problem, not an invalid API key. The previous API error handler incorrectly grouped provider 400, 401, and 403 responses under a generic credentials/configuration message.
- The roadmap workflow now sends a compact provider-facing schema and maps it into the full application schema, which is still validated by Pydantic before persistence. A direct live `GeminiRoadmapResponse` generation using `gemini-3.1-flash-lite` returned HTTP 200. The full application roadmap endpoint has not yet completed: with the configured `gemini-3.5-flash-lite` it returned HTTP 503 after the schema fix; with `gemini-3.1-flash-lite` one response failed the application's stricter Pydantic validation (HTTP 502), and a retry returned HTTP 503. No roadmap was persisted in these live probes; they used temporary SQLite databases only. Automated mapping/validation and mocked persistence tests pass. The page now displays the provider status, offers a Gemini retry, and keeps the demo fallback as a separate student-selected action.
- Provider-facing errors distinguish invalid request (400), authentication (401), permission (403), unavailable model (404), quota (429), and temporary service failure (503) without exposing provider payloads or secrets.
- A separate live request to `gemini-2.5-flash` returned HTTP 404 with a provider message that the model is no longer available to new users. This is why the configured model was not silently changed based on model-list metadata alone. The selected model remains `gemini-3.5-flash-lite`, which completed live text and small structured generation requests.
- Live answer-evaluation and interview-question workflows were not completed. A final explicitly requested outbound verification was blocked by the automatic approval reviewer because the session had reached its usage limit; no request was sent. The reviewer message said this was a review/usage-limit failure, not a safety rejection.

Google documents that complex or deeply nested structured-output schemas can be rejected with HTTP 400; the app retains complete local Pydantic validation after using a smaller provider schema. See the [Gemini structured-output documentation](https://ai.google.dev/gemini-api/docs/structured-output).
