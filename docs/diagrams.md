# Diagrams

GitHub draws these from the text below, so they are updated in the same commit as the code.

1. [Codebase architecture](#1-codebase-architecture)
2. [Database](#2-database)
3. [UML class diagram](#3-uml-class-diagram)
4. [Sequence: from upload to alert](#4-sequence-from-upload-to-alert)
5. [Infrastructure and network](#5-infrastructure-and-network)

## 1. Codebase architecture

Business rules live in `src/lib`; pages and API routes only call them. Every database query uses the client in `db.ts`, and only `ai.ts` talks to the AI.

```mermaid
flowchart TB
  browser["Browser"]

  subgraph app["src/app (Next.js server)"]
    pages["Pages<br/>projects, reviews, approved, alerts, login"]
    routes["API routes<br/>login, upload, compare, decision, health"]
  end

  subgraph ui["src/components"]
    components["Dashboard, ReviewDesk, BriefUpload,<br/>Building (3D), ReviewForm"]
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

## 2. Database

Every business table has `organisationId`. Below the project level, foreign keys use the pair `(parent id, organisationId)`, so PostgreSQL refuses a row that links two organisations.

```mermaid
erDiagram
  Organisation ||--o{ User : has
  Organisation ||--o{ Project : owns
  User ||--o{ Session : "logs in with"
  Project ||--o{ DocumentVersion : contains
  User ||--o{ DocumentVersion : uploads
  Project ||--o{ Analysis : contains
  User ||--o{ Analysis : runs
  DocumentVersion ||--o{ Analysis : "compared from"
  DocumentVersion ||--o{ Analysis : "compared to"
  Analysis ||--o{ Change : finds
  Change ||--o{ Decision : "decided by"
  User ||--o{ Decision : makes
  Decision ||--o{ Alert : sends

  Organisation {
    text id PK
    text slug UK
    text name
    text brandColor
    boolean requireApprovalComment
  }
  User {
    text id PK
    text organisationId FK
    text email UK
    text name
    text passwordHash
    Role role "DESIGNER, REVIEWER, VIEWER"
    Department department "nullable"
  }
  Session {
    text id PK "hash of the cookie token"
    text userId FK
    timestamp expiresAt
  }
  Project {
    text id PK
    text organisationId FK
    text name
  }
  DocumentVersion {
    text id PK
    text organisationId FK
    text projectId FK
    int number "unique per project"
    text fileName
    bytea originalFile
    text text
    text uploadedById FK
    timestamp createdAt
  }
  Analysis {
    text id PK
    text organisationId FK
    text projectId FK
    text fromVersionId FK
    text toVersionId FK
    AnalysisStatus status "RUNNING, COMPLETED, FAILED"
    text errorMessage "nullable"
    text model "nullable"
    int promptTokens "nullable"
    int completionTokens "nullable"
    text createdById FK
    timestamp startedAt
    timestamp finishedAt "nullable"
  }
  Change {
    text id PK
    text organisationId FK
    text analysisId FK
    text field
    text oldValue "nullable"
    text newValue "nullable"
    text oldEvidence "nullable"
    text newEvidence "nullable"
    Department[] departments "confirmed by the reviewer"
    Department[] aiDepartments "suggested by the AI"
    text suggestedAction
    Certainty certainty "INFERRED, UNCERTAIN"
    boolean evidenceFound "checked by our server"
    ChangeStatus status "PENDING, APPROVED, REJECTED"
    timestamp createdAt
  }
  Decision {
    text id PK
    text organisationId FK
    text changeId FK
    text reviewerId FK
    ChangeStatus outcome
    text comment "nullable"
    timestamp createdAt
  }
  Alert {
    text id PK
    text organisationId FK
    text decisionId FK
    Department department "unique per decision"
    timestamp createdAt
  }
```

## 3. UML class diagram

The code uses modules of functions rather than classes, so each `src/lib` file is shown with the stereotype `module`. `HttpError` and `AiError` are the only classes. An open arrow means "uses"; a hollow triangle means "extends".

```mermaid
classDiagram
  direction LR

  class http {
    <<module>>
    +respond(work) Response
    +requireUser(request, action) User
    +isSameOrigin(request) boolean
  }
  class auth {
    <<module>>
    +createSession(userId)
    +destroySession()
    +getCurrentUser() User
  }
  class permissions {
    <<module>>
    +can(role, action) boolean
  }
  class projects {
    <<module>>
    +listProjects(viewer) Project[]
    +getProject(viewer, id) Project
  }
  class versions {
    <<module>>
    +listVersions(viewer, projectId) DocumentVersion[]
    +getVersionFile(viewer, projectId, number) File
    +addVersion(user, projectId, file) DocumentVersion
  }
  class documents {
    <<module>>
    +readDocument(fileName, bytes) string
  }
  class analyses {
    <<module>>
    +listAnalyses(viewer, projectId) Analysis[]
    +getNextComparison(viewer, projectId) VersionPair
    +runComparison(user, projectId)
    -claimRun(user, projectId, from, to, startedAt) string
  }
  class ai {
    <<module>>
    +compareBriefs(oldText, newText) Comparison
    +parseComparison(raw, oldText, newText) Change[]
    -hasEvidence(change, oldText, newText) boolean
  }
  class decisions {
    <<module>>
    +decideChange(reviewer, changeId, input)
    +listPending(viewer) Change[]
    +listApproved(viewer, projectId) Change[]
    +listAlerts(viewer) Alert[]
  }
  class Error {
    +message: string
  }
  class HttpError {
    +status: number
  }
  class AiError

  Error <|-- HttpError
  Error <|-- AiError
  decisions ..> permissions
  decisions ..> HttpError
  http ..> permissions
  http ..> auth
  http ..> HttpError
  versions ..> projects
  versions ..> documents
  versions ..> HttpError
  documents ..> HttpError
  analyses ..> projects
  analyses ..> ai
  analyses ..> HttpError
  ai ..> AiError
```

## 4. Sequence: from upload to alert

```mermaid
sequenceDiagram
  autonumber
  actor D as Designer
  actor R as Reviewer
  actor M as Marketing
  participant S as Next.js server
  participant P as PostgreSQL
  participant A as AI API

  Note over D,A: Every request: session cookie → user, role and organisation from the database

  D->>S: Upload version 2
  S->>S: Check role, file type, size and text
  S->>P: Save as a new version

  D->>S: Compare
  S->>P: Mark analysis RUNNING
  S->>A: Both texts + required answer format
  alt AI answers
    A-->>S: List of changes with quotes
    S->>S: Check format, and find each quote in the briefs
    S->>P: Save changes as PENDING, analysis COMPLETED
    S-->>D: Show changes
  else Timeout, error or unreadable answer
    S->>P: Mark analysis FAILED
    S-->>D: Files are safe, please retry
  end

  R->>S: Approve one change
  S->>S: Check role, organisation, evidence and comment
  S->>P: Set APPROVED only if still PENDING
  alt Someone decided first
    P-->>S: 0 rows changed
    S-->>R: 409 already decided
  else Updated (one transaction)
    P-->>S: 1 row changed
    S->>P: Save decision and one alert per department
    S-->>R: Approved
  end

  M->>S: Open alerts
  S->>P: Alerts for this organisation and department
  S-->>M: Facade: limestone → terracotta
```

## 5. Infrastructure and network

### Network

Everything runs on one server in a public subnet of a VPC in AWS Mumbai (`ap-south-1`). Only Caddy can be reached from the internet.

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

SSH reaches the server itself, not Caddy.

### Deployment

```mermaid
sequenceDiagram
  autonumber
  actor D as Developer
  participant G as GitHub Actions
  participant I as AWS IAM
  participant E as ECR (image store)
  participant M as Systems Manager
  participant S as EC2 server

  D->>G: git push to main
  G->>G: Lint, types, tests
  Note over G: A failure stops here
  G->>I: Prove identity (OIDC)
  I-->>G: Temporary login, this repo's main branch only
  G->>E: Build and push images
  G->>M: Run the deploy script
  M->>S: Start on-server.sh
  S->>E: Pull images
  S->>S: Migrate database, restart, health check
  S-->>G: Success or failure, through Systems Manager
```
