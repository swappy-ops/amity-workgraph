# Amity WorkGraph

### Internal Campus Opportunity Infrastructure

Amity WorkGraph is a closed-network collaboration and opportunity platform designed for students and faculty within a university environment.

The platform explores how trusted institutional systems can support freelance work, collaborative projects, research opportunities, and campus coordination through role-based infrastructure and structured workflows.

---

# Overview

Amity WorkGraph started as an attempt to solve a recurring campus problem:

opportunities existed, but access to them was fragmented, informal, and inconsistent.

Students often discovered freelance work, research opportunities, or collaborative projects through disconnected WhatsApp groups, personal networks, or scattered announcements. Faculty faced similar friction while trying to identify reliable collaborators or distribute opportunities efficiently.

The platform was designed as a structured internal system where verified students and faculty could:
- post opportunities
- submit applications
- review candidates
- manage workflows
- coordinate collaborations

within a trusted institutional environment.

Instead of functioning like a public marketplace, Amity WorkGraph focuses on closed-network infrastructure built around verified campus identity systems.

---

# Core Idea

Most opportunity systems inside universities operate through fragmented communication channels.

This creates:
- poor discoverability
- inconsistent trust
- duplicate coordination effort
- weak institutional memory
- scattered collaboration pipelines

Amity WorkGraph attempts to centralize these systems through:
- verified identity infrastructure
- role-based workflows
- structured applications
- persistent dashboards
- centralized opportunity discovery

---

# Key Features

## Role-Based Identity System

Separate workflows for:
- students
- faculty

Enrollment-based identity logic ensures all activity remains tied to verified institutional users.

---

## Opportunity Posting System

Faculty and students can:
- publish opportunities
- define compensation
- specify requirements
- manage application pipelines

---

## Structured Application Workflows

Applicants can:
- submit proposals
- place bids
- track application status
- manage participation history

Posters can:
- review candidates
- accept/reject applications
- manage workflow progression

---

## Dynamic Opportunity Feed

Multi-dimensional filtering system supporting:
- role-based discovery
- opportunity browsing
- application tracking
- dashboard persistence

---

## Iterative Authentication Architecture

The authentication system evolved across multiple implementation stages:

### V1

Static client-side authentication prototype.

### V2

Enrollment-based identity resolution using backend user creation logic.

### V3

bcrypt-secured password authentication with durable identity persistence and cryptographic verification.

---

# System Architecture

```text
Frontend Client
    ↓
Authentication Layer
    ↓
REST API Gateway
    ↓
Application Logic
    ↓
libSQL Database (file / in-memory / Turso cloud)
    ↓
Role-Based Workflow System
```

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- libSQL / SQLite (`@libsql/client`) — file-backed locally, in-memory on serverless cold starts, Turso cloud for persistence

**Authentication**
- bcryptjs
- Enrollment-based identity verification
- Session persistence

## Database Design

The platform uses a relational three-table architecture:

### users

Stores:
- identity markers
- enrollment numbers
- role designation
- password hashes

### jobs

Stores:
- opportunity definitions
- compensation metadata
- posting relationships

### applications

Stores:
- applicant mappings
- proposals
- bid values
- workflow state

Database-level integrity constraints prevent duplicate applications and enforce referential consistency.

## Example Workflow

1. Faculty logs in and posts an opportunity.
2. Students browse the opportunity feed.
3. Students submit proposals and bids.
4. Faculty reviews applications.
5. Selected applicants are accepted into the workflow.

## Running Locally

Install once at the repository root (npm workspaces cover both apps):

```bash
npm install
```

**Backend**

```bash
npm run dev:backend   # http://localhost:3001 (nodemon) — or npm run start -w backend
```

On first run it creates `backend/data/amity.db` and seeds demo data.
Requires Node.js 20+. No experimental flags, no native build steps — `@libsql/client` ships prebuilt binaries.

**Frontend**

```bash
npm run dev:frontend  # http://localhost:5173, proxies /api → :3001
```

**Quick test**

```bash
npm run test:demo     # exercises the in-browser demo API mirror
```

---

# Deploying to Vercel

This repo is built for a single-project Vercel deployment using
[Vercel Services](https://vercel.com/kb/guide/vercel-services) — the Vite SPA
(`frontend/`) and the Express API (`backend/`) deploy together behind one URL:

```
https://<your-app>.vercel.app
 ├─ /api/*   → Express serverless function (backend/src/app.js)
 ├─ /health  → same function
 └─ /*       → SPA (client-side routing handled by the framework preset)
```

Steps:

1. Push this repo to GitHub, then **New Project → Import** on Vercel.
   `vercel.json` defines the two services; make sure the project's **Root Directory
   setting is empty (repository root)** — a saved subdirectory (e.g. `frontend`)
   overrides everything and yields a static-only deploy.
2. *(Optional, recommended)* Create a free [Turso](https://turso.dev) database and set
   the project environment variables `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
   Without them the API runs an **in-memory** SQLite that reseeds on every cold start —
   fine for demos, not for durable data.
3. Deploy from the repo root, letting Vercel build remotely (so it installs
   Linux-native binaries): `vercel deploy --prod`.
   ⚠️ After the first import, check **Project Settings → General → Root Directory**
   is empty (repository root). If Vercel saves it as `frontend`, the services config
   is ignored and you get a static-only deploy with no API.

> Note: this repo intentionally ships **without a root `package-lock.json`**.
> npm records platform-specific optional binaries (vite/rolldown, libSQL) only for
> the machine that generated the lock, which breaks Vercel's Linux build. The builder
> runs `npm install` fresh on Linux; to add a lock back later, generate one in Linux CI.

## Live demo

**https://amity-workgraph.vercel.app** — the wizard appears on first visit; pick
*Explore in demo mode* to browse instantly, or connect to the bundled serverless API.

## The Cloud Setup Wizard

On first visit, the deployed app shows a **cloud setup overlay** — a small wizard so
anyone can explore the deployment without preconfigured environment variables:

- **Step 1 — Choose mode**
  - *Explore in demo mode*: the entire app runs on an in-browser mirror of the API
    (same routes, validation and seed data, persisted only in `localStorage`). Zero backend required.
  - *Connect a live backend*: go to step 2.
- **Step 2 — Connection**
  - *This deployment*: uses the bundled serverless API (same origin).
  - *Custom API URL*: point the SPA at any Amity WorkGraph backend (e.g. a Render/Railway instance).
  - A **Test connection** button pings `/api/health` and reports the backend's database mode
    (`turso` / `in-memory` / `file`) before letting you in.
- The choice is saved to `localStorage` and can be changed anytime via the
  **☁ chip** in the navbar. If a live backend goes unreachable mid-session, the wizard reopens automatically.

---

# Design Philosophy

Amity WorkGraph was designed around:

- institutional trust
- workflow clarity
- operational simplicity
- structured collaboration
- persistent coordination systems

Rather than functioning as a generic freelance platform, the system focuses on building trusted internal infrastructure for academic environments.

---

# Known Limitations

- No JWT-based authentication layer (trust is tied to the enrollment header)
- No password recovery system
- No university SSO integration
- In-memory serverless mode resets on cold start — attach Turso for persistence

---

# Future Directions

## Platform Hardening

- University SSO integration
- JWT authentication
- Password recovery flows
- Postgres/Turso multi-region scaling (libSQL driver already in place)

## From Opportunity Feed to Talent Graph

The longer-term direction is to grow the opportunity marketplace into a structured student talent database — a single queryable record per student covering people, skills, specializations, projects, and portfolio status.

Key components:

- **Structured intake** — a formal intake sheet plus a structured interview process; interview transcripts are converted into structured student records instead of living as unstructured notes.
- **Derived opportunity intelligence** — job profiles and target company types are computed *from* the accumulated student data, then mapped against real companies to surface placement and internship opportunities.
- **Internal talent dashboard** — an internal-facing view of students and their structured information, connected out to live profiles such as LinkedIn.
- **Profile freshness** — periodic monitoring of public profiles so records reflect what students are actually doing now, not just what they entered at intake. Public-data-only and rate-limited.

## Beyond Jobs: Campus Event Infrastructure

Placements are one output among several first-class workstreams. The same graph should carry:

- exhibitions and shows
- seminars and events
- portfolio review sessions
- classes and workshops
- guest lectures

Each becomes an event type in the graph connecting students, faculty, and external partners — so institutional memory accumulates across every kind of engagement, not only hiring.

## Longer Horizon

- Multi-campus deployment
- Auditable work records
- Alumni collaboration systems
- Cross-department opportunity discovery
- Institutional analytics dashboards

---

# Author

Swapnil Karki
