<!-- 4ba48ac0-7fe1-4198-8a0e-876e5ed6542a 45f1bfd8-1d34-4baf-bde4-68fed060d79e -->
# Plan: Prepare TS MCP Proxy for OSS + Feature Parity

## Assumptions

- CI/CD: GitHub Actions
- Node: >=18 (prefer 20 LTS)
- Releases: semantic-release on branches: main (stable), beta (prerelease); GitHub releases/tags; npm publish enabled
- Keep docs for later; focus on build/tests/release and code parity

## Phase 1 — Repo hygiene (OSS prep)

1) Copy dev configs from Go repo

- Copy `.vscode/` and `.cursor/` to `gs-mcp-redactor/`; keep existing indentation/style
- Bring lsmcp rules; ensure TypeScript LSP rules active

2) Add semantic-release with 2 channels (and npm publish)

- Create `.releaserc.json` with branches: `[{ name: "main" }, { name: "beta", prerelease: true }]`
- Plugins: `@semantic-release/commit-analyzer`, `@semantic-release/release-notes-generator`, `@semantic-release/changelog`, `@semantic-release/npm`, `@semantic-release/github`, `@semantic-release/git`
- NPM plugin: publish package and write computed version to `package.json`
- Git plugin: commit `package.json`, `package-lock.json`, and `CHANGELOG.md`
- CI secrets: `NPM_TOKEN`, `GITHUB_TOKEN`; use `actions/setup-node` with registry URL

3) Enforce conventional commits with mandatory scope

- `commitlint.config.cjs` extending `@commitlint/config-conventional`; rule `scope-empty: [2, 'never']`
- Husky hook `commit-msg` → commitlint; Commitizen config `.czrc`

4) Rename package/project for OSS

- In `package.json`: set `name` to `@growthspace-engineering/gs-mcp-redactor` (scoped)
- Ensure `private` is absent or `false`; add `publishConfig: { access: "public" }`
- Update `repository`, `bugs`, `homepage`

5) Testing setup

- Add Jest (`jest`, `ts-jest`, `@types/jest`) with `jest.config.ts` (ts-jest preset)
- Scripts: `test`, `test:watch`, `test:cov`

6) CI workflows

- `.github/workflows/ci.yml` (PRs): cache deps, build, run tests with coverage, upload coverage artifact
- `.github/workflows/release.yml` (push main/beta): build, test, run semantic-release

## Phase 2 — Feature parity (functional)

A) Transport & upstream connectivity

- Add Streamable HTTP client transport with headers (use SDK client transport if headers supported; else add minimal custom transport using `fetch`+`eventsource` to inject headers)
- Optional SSE fallback (for compatibility)

B) Env var expansion in config

- In `src/config.ts`, expand `${VAR}` in `headers`, `args`, `url` before constructing clients

C) Per-client subroutes + HTTP auth

- One MCP `Server` per upstream; mount each at `/${name}/...` in Express
- Add Bearer-token middleware per route (configurable per upstream)

D) Tool allow/block lists

- Config: `{ toolFilter: { mode: 'allow'|'block', list: string[] } }`
- Filter `tools/list` results accordingly

E) Redaction service + audit

- Implement `src/redaction/{options.ts,matcher.ts,generic.ts,service.ts,audit.ts}`
- Generic email/phone scan; dictionary matcher (Aho–Corasick or trie)
- `Options`: `enabled`, `keys`, `verboseAudit`
- `service.RedactResponse`: redact-all or key-based recursion; JSON-in-text handling
- `audit`: pre/post JSON files (pretty) under `redaction_audit/<client>/`
- Wrap tool/prompt/resource responses based on per-upstream config

F) Tests first

- Unit tests: env expansion, tool filtering, redaction (generic + dictionary), JSON-in-text handling, audit file creation, route auth
- Minimal integration test for Streamable HTTP transport happy-path (mock acceptable)

## Phase 3 — Delivery loop for each feature

For each slice:
1) Run tests to confirm baseline
2) Add/mark TODO tests for the slice
3) Implement code
4) Ensure tests pass; coverage ≥ 80%
5) Build passes; commit atomic changes with conventional message (mandatory scope)
6) Skip docs until parity achieved
7) Update plan TODOs as part of commits

## Files to add/update (key)

- `package.json`: name (scoped), scripts, husky prepare, devDeps, `publishConfig`, remove `private`
- `.releaserc.json`
- `commitlint.config.cjs`, `.czrc`, `.husky/commit-msg`
- `jest.config.ts`, `tsconfig.json` (if needed for tests)
- `.github/workflows/ci.yml`, `.github/workflows/release.yml`
- `src/config.ts` (env expansion), `src/client.ts` (transport wiring)
- `src/server-http.ts` (Express with subroutes & auth) or adapt existing `sse.ts`
- `src/redaction/*` and wrappers in `src/mcp-proxy.ts`

### To-dos

- [x] Copy .vscode, .cursor, and lsmcp rules into TS project
- [x] Activate lsmcp for TypeScript workspace in Cursor
- [x] Add semantic-release with main/beta channels and config
- [x] Add commitlint+husky+commitizen; enforce mandatory scope
- [x] Rename package to @growthspace-engineering/gs-mcp-redactor
- [x] Add Jest (ts-jest) config and scripts
- [x] Add GitHub Action: PR tests with coverage artifact
- [x] Add GitHub Action: release on push to beta/main
- [ ] Implement streamable HTTP client transport with headers
- [ ] Implement ${VAR} expansion in headers/args/url
- [ ] Serve per-client subroutes with Bearer auth middleware
- [ ] Implement allow/block tool filter per upstream
- [ ] Implement redaction service (generic+dictionary, options)
- [ ] Wrap tools/prompts/resources + audit pre/post files
- [ ] Add unit tests for env, filters, redaction, audit, routes
- [ ] Add minimal integration test for streamable HTTP
- [ ] Ensure build/tests pass; clean TODOs; small atomic commits

