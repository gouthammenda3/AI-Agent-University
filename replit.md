# AI Agent University

Universal AI agent registration, capability mapping and evidence-backed demonstration examinations. Read `README.md` for architecture, setup, manual testing, extension points and limitations.

## Product constraints

- V0.1 uses a demonstration adapter and synthetic environment only. Never connect customer agents, execute uploaded code, or collect agent credentials.
- No paid model calls, live LLM judge, autonomous exam generation, payments, certification or enterprise deployment in this version.
- Support any domain/framework; no required industry specialization.
- Evidence over claims. Never fabricate results, performance statistics, or overall scores from incomplete coverage.
- Demonstration execution is not measurement of the registered agent; customer-agent capabilities remain not assessed.
- Capability suggestions use explicit rules and require developer confirmation. Profile edits require reconfirmation.
- Calendar conflict testing demonstrates extensible architecture, not a platform specialization.

## Run and verify

- API workflow: `artifacts/api-server: API Server`.
- Web workflow: `artifacts/agent-university: web`.
- `pnpm --filter @workspace/api-server run migrate:dev` — initial development schema and catalog, never production/startup.
- `pnpm --filter @workspace/api-server run test` — pytest including PostgreSQL integration tests.
- `pnpm run typecheck` — all TypeScript packages.
- `pnpm --filter @workspace/api-spec run codegen` — regenerate frontend contracts.

## Architecture decisions

- React + TypeScript; Python + FastAPI modular domain backend; PostgreSQL with psycopg pooling.
- Retain a narrow Express authentication gateway for canonical Replit-managed Clerk verification and production proxy compatibility. Domain behavior remains Python.
- Python uses a private Unix socket in a mode-0700 directory; the gateway strips client identity and injects verified identity. Do not expose the Python service directly.
- Schema source: versioned SQL under `artifacts/api-server/python/migrations/`. The template Drizzle package is unused and must not overwrite this schema.
- No startup DDL or production migration script. Production schema changes follow managed Publish behavior.
- Profile/report evidence snapshots are revisioned and transactionally saved.

## Pointers

- Frontend: `artifacts/agent-university/src/`.
- Domain modules/tests: `artifacts/api-server/python/`.
- API source of truth: `lib/api-spec/openapi.yaml`.
- Extension point: examination plugin registry; AI evaluator is an interface only.
- Private history is currently capped at the newest 500 rows; dashboard aggregates are not capped.
