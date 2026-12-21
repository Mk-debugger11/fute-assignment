# 🏗️ Project Change Desk

**A project brief changed. Who needs to know?** Upload the new version: AI finds what changed, a reviewer approves it, and only the affected teams are alerted.

[![CI/CD](https://github.com/Mk-debugger11/fute-assignment/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Mk-debugger11/fute-assignment/actions/workflows/ci-cd.yml) ![Next.js: 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white) ![TypeScript: 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) ![Three.js: 3D](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white) ![PostgreSQL: 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white) ![Docker: Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

### 👉 [Open the live demo](https://13-202-244-253.sslip.io)

Account passwords are shared separately.

## How it works

| 1. Upload | 2. Compare | 3. Review | 4. Alert |
|---|---|---|---|
| 📄 The designer uploads a TXT or PDF brief. Old versions are kept. | 🤖 AI lists each change with quotes from both versions. | ✅ A reviewer approves or rejects each change. | 🔔 Only the affected departments are told. |

| The AI's findings, ready for review | The alert Marketing receives |
|---|---|
| ![Pending review screen](docs/screenshots/2-reviewer-pending.png) | ![Marketing alert screen](docs/screenshots/3-marketing-alert.png) |

More screenshots: [designer's comparison](docs/screenshots/1-designer-comparison.png), [Beta denied access to an Alpha project](docs/screenshots/4-beta-denied.png)

## What is included, and what is not

| ✅ Included | |
|---|---|
| **Two organisations, one codebase** | Alpha and Beta have their own users, projects, colours and approval settings |
| **Access rules on the server** | Another organisation's project returns 404, a forbidden action returns 403 |
| **Protection from invented changes** | The server looks for every AI quote in the briefs. Not found means it cannot be approved |
| **Full history** | Every version and every decision is kept, with who, when and why |
| **Failure handling** | Bad files get a clear message. If the AI fails, nothing is lost and the designer can retry |
| **Tests and automatic deployment** | A push to `main` goes live on AWS only if all tests pass |

| ❌ Not included | |
|---|---|
| **OpenAI's own API** | The app uses the OpenAI SDK but currently runs on Groq. Switching needs only environment variables |
| **Signup, password reset, admin screen** | Accounts are created from seed data |
| **Limits on logins and AI spending** | There is no login rate limit and no daily AI budget per organisation |
| **Scanned PDFs** | Only PDFs with real text can be read |
| **A backup server** | One server runs everything. Its disk is copied daily |

## Contents

[Architecture](#architecture) · [Run locally](#run-locally) · [Tests](#tests) · [Add an organisation](#onboarding-an-organisation) · [Deployment](#deployment) · [AI usage and cost](#ai-usage-and-cost) · [Other limitations](#other-limitations) · [Time spent](#time-spent) · [Disclosure](#disclosure)

## Architecture

More diagrams: [all database columns, UML classes, the upload-to-alert sequence, and the deployment steps](docs/diagrams.md).

```mermaid
flowchart TB
  browser["Browser"]

  subgraph app["src/app (Next.js server)"]
    pages["Pages<br/>projects, reviews, approved, alerts, login"]
    routes["API routes<br/>login, upload, compare, decision, health"]
  end

  subgraph ui["src/components"]
    components["ActionForm, ReviewForm,<br/>ChangeCard, ApprovedList"]
  end

  subgraph lib["src/lib"]
    subgraph gate["Who is asking, and may they?"]
      http["http.ts<br/>requireUser, respond"]
      auth["auth.ts<br/>sessions"]
      permissions["permissions.ts<br/>can"]
    end
    subgraph rules["Business rules"]
      projects["projects.ts"]
      versions["versions.ts"]
      analyses["analyses.ts<br/>run and retry"]
      decisions["decisions.ts<br/>approval, feed, alerts"]
    end
    documents["documents.ts<br/>file checks, text extraction"]
    ai["ai.ts<br/>AI call, evidence check"]
    db["db.ts<br/>Prisma client"]
  end

  postgres[("PostgreSQL")]
  llm["AI API<br/>OpenAI-compatible"]

  browser -->|"opens a page"| pages
  browser -->|"submits a form"| routes
  pages --> components
  pages --> gate
  pages --> rules
  routes --> gate
  routes --> rules
  versions --> documents
  analyses --> ai
  rules --> db
  gate --> db
  db --> postgres
  ai --> llm
```

| Concern | Where |
|---|---|
| Login and sessions | `src/lib/auth.ts` |
| Who may do what | `src/lib/permissions.ts` |
| File checks and text extraction | `src/lib/documents.ts` |
| AI call, answer and evidence checks | `src/lib/ai.ts` |
| Comparison state and retry | `src/lib/analyses.ts` |
| Approval rules, feed and alerts | `src/lib/decisions.ts` |
| Database schema and migrations | `prisma/schema.prisma`, `prisma/migrations/` |

### Database

```mermaid
erDiagram
  Organisation ||--o{ User : has
  Organisation ||--o{ Project : owns
  User ||--o{ Session : "logs in with"
  Project ||--o{ DocumentVersion : "contains (append-only)"
  Project ||--o{ Analysis : "AI comparisons"
  Analysis ||--o{ Change : finds
  Change ||--o{ Decision : "history (append-only)"
  Decision ||--o{ Alert : sends
```

An `Analysis` is `RUNNING`, `COMPLETED` or `FAILED`. A `Change` is `PENDING`, `APPROVED` or `REJECTED`.

### How the main rules are enforced

- **Organisation isolation.** The organisation comes from the login session, never from the request. Every query filters by it, and another organisation's data returns 404. Foreign keys include `organisationId`, so the database also refuses rows that link two organisations.
- **Approval cannot be bypassed.** `decideChange()` is the only code that sets a change's status. It checks role, organisation, evidence and comment, then updates only if the status is still what the reviewer saw. Of two simultaneous decisions, one is refused.
- **Invented changes.** The server checks that each quote is in the document and that the value is in the quote. If not, the change is flagged and cannot be approved. This does not catch wrong judgement, such as a missing department, so a person reviews every change and can correct the departments.
- **AI failure.** The comparison is marked `FAILED`, the uploaded files are untouched, and the designer can retry.

## Run locally

Needs Node 24+ and Docker.

```bash
npm install
cp .env.example .env     # then fill in SEED_PASSWORD and the LLM_ values
npm run db:up            # PostgreSQL in Docker
npx prisma migrate deploy
npm run db:seed
npm run dev              # http://localhost:3000
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `SEED_PASSWORD` | Password given to the test accounts when they are first created |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Any OpenAI-compatible API |
| `LLM_TIMEOUT_MS` | Optional, default 30000. Set to 1 to demonstrate a timeout |

Test accounts: `designer@alpha.test`, `reviewer@alpha.test`, `marketing@alpha.test`, `sales@alpha.test`, `designer@beta.test`, `reviewer@beta.test`, `marketing@beta.test`. The password is shared separately. The sample briefs are in `samples/`.

## Tests

```bash
npm test            # needs the seeded database; the AI is faked, so it is free
npm run lint
npm run typecheck
```

They cover organisation isolation, role permissions, AI answer parsing and invented evidence, AI timeout and retry, simultaneous approvals, comment rules and alert routing.

## Onboarding an organisation

Add an entry to the list in `prisma/seed.ts` with its name, brand colour, approval setting, project and users, then run the seed. Beta was added this way: it has its own colour and requires a comment on every approval. No code is copied. For 100 organisations, an admin screen would write the same rows.

## Deployment

```mermaid
flowchart LR
  users["Users"]
  admin["Developer"]
  fw{{"Firewall<br/>(security group)"}}

  subgraph ec2["EC2 server: t3.micro, fixed public IP"]
    caddy["Caddy<br/>HTTPS certificate"]
    next["Next.js app<br/>not public"]
    pg[("PostgreSQL<br/>not public")]
    disk[("Encrypted disk<br/>20 GB")]
  end

  llm["AI API<br/>(Groq)"]
  snap[("Daily snapshots<br/>last 3 kept")]

  users -->|"HTTPS 443<br/>HTTP 80 redirects"| fw
  admin -->|"SSH 22<br/>one address only"| fw
  fw -->|"80, 443"| caddy
  caddy -->|"3000"| next
  next -->|"5432"| pg
  pg --> disk
  next -->|"HTTPS, outbound"| llm
  disk --> snap
```

One `t3.micro` EC2 server in Mumbai runs Caddy, the app and PostgreSQL with Docker Compose. Only ports 80 and 443 are public; SSH is limited to one address. The disk is encrypted, with a daily snapshot policy that keeps the last three.

Every push to `main` runs `.github/workflows/ci-cd.yml`:

```
lint, types, tests ──▶ build images ──▶ Amazon ECR ──▶ server pulls, migrates, restarts, health check
```

A failed test stops the deployment. GitHub stores no AWS key: it gets a temporary login (OIDC) that is valid only for this repository's `main` branch and can only push these images and run the deployment on this server.

For a new server, create `/home/ec2-user/.env` (mode 600) with `DOMAIN`, `POSTGRES_PASSWORD`, `SEED_PASSWORD` and the `LLM_` values, then set its id in the workflow.

Migrations run before the app starts. `GET /api/health` reports whether the app can reach its database. For problems, run `docker compose ps` and `docker compose logs app` on the server.

## AI usage and cost

The app uses the official OpenAI SDK with a configurable address. **It currently runs on Groq (`openai/gpt-oss-120b`), not on the OpenAI API.** Switching needs only the three `LLM_` variables; it has not been tested against OpenAI itself.

Comparing the sample briefs takes about 2 seconds and roughly 600 input and 700 output tokens, which costs less than $0.001 at Groq's listed prices. Spending is limited by a 20,000-character document limit, an output token limit, and refusing to repeat a finished comparison.

## Other limitations

Besides the [features not included](#what-is-included-and-what-is-not):

- "Current" values are matched by field name, so if the AI names the same field differently, both appear as current.
- Failed comparisons can be retried without limit.
- Uploaded files are stored in the database, which suits small briefs but not large files.

## The building

The 3D building is an illustration, not a model of the real project. It is drawn from boxes in code ([building-scene.tsx](src/components/building-scene.tsx)), and [zones.ts](src/lib/zones.ts) decides which part a change belongs to by the words in its name. A pending change is see-through, an approved one is solid. Every fact and button is also plain HTML, so the app works without WebGL.

## Time spent

About 2.5 hours: 12:30 to 15:00 IST on 21 December 2026.

## Disclosure

Built with Claude Code (Anthropic) as an AI coding assistant. Main open-source libraries: Next.js, React, Tailwind CSS, Three.js, React Three Fiber, Drei, Motion, Prisma, OpenAI SDK, Zod, unpdf and Vitest.
