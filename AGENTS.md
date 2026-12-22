# StudentPulse AI engineering instructions

## Before changing code

- Read [project context](docs/PROJECT_CONTEXT.md), [architecture](docs/ARCHITECTURE.md), and the relevant [feature map](docs/FEATURE_MAP.md), [API reference](docs/API_REFERENCE.md), [database reference](docs/DATABASE_REFERENCE.md), [development guide](docs/DEVELOPMENT_GUIDE.md), and [known issues](docs/KNOWN_ISSUES.md).
- Inspect the current source, tests and git status. Treat the working tree as the source of truth and preserve unrelated changes. Trace the existing workflow and briefly explain the approach before implementation.
- Reuse the existing React components, Axios client, auth context, FastAPI dependencies, SQLAlchemy models, Pydantic schemas and services. Follow local naming and style. Avoid unnecessary abstractions, dependencies, duplicate features and unrelated edits.

## Data, security and AI

- Derive ownership from the authenticated student; check parent ownership and accessible roles as well as child IDs. Keep shared role templates read-only. Never trust ownership fields supplied by a client.
- Keep Gemini credentials, JWT secrets, passwords, tokens and private data out of browser bundles, logs, examples, commits and tool output. Use environment templates for documentation.
- Validate request and Gemini response data at the server boundary. Preserve factual grounding, source labels, and educational-use messaging. Keep AI provider requests server-side.
- Use additive, backward-compatible migrations and preserve existing rows. Never reset the user's database or seed fictional data into real accounts. Test schema changes on isolated data.

## Verification and delivery

- Add or update tests covering changed behavior, validation, ownership and regressions as appropriate. Use isolated temporary databases and mocked provider calls for automated tests.
- Run the relevant backend tests, frontend lint and production build. Investigate failures and report existing failures separately. Verify affected browser workflows when the change requires it.
- Keep public API contracts and existing functionality compatible unless the requested change requires otherwise. Update adjacent documentation when contracts, models, or architecture change.
- Summarize the specific changes, verification results and remaining limitations. Claim completion only to the extent verified.
