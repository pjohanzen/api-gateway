# FCA Integration Gateway - Web Admin Dashboard

This is the central administration dashboard and Terminal UI (TUI) for the **FCA Integration Gateway**. It acts as a translation layer between external Funeral Management Systems and FCA's CRM ecosystem (Pipedrive).

## Core Architecture: Connector Workspaces

The application is built around the concept of **Connector Workspaces**. The gateway supports multiple CRMs through reusable, generic connector tooling. 

Currently supported integration partners:
* **Gather** (Production Ready / MVP)
* **Kindred** (Planned)
* **Passare** (Planned)
* **SRS** (Planned)

### Project Structure

- **`/` (Connector Hub):** The central landing page that dynamically loads available connector statuses from `/api/connectors`.
- **`/[connector]/...` (Dynamic Workspaces):** All integration tools are fully generalized and dynamically scope themselves to the active connector's context.

### Features
* **Integration Wizard:** Guided onboarding flow for setting up pipelines and authentications.
* **Payload Simulator:** Simulate incoming webhooks for the active CRM.
* **Request Replay:** Audit and resend failed Webhooks.
* **Interactive TUI (`tui.js`):** A robust terminal-based interface mirroring the workspace architecture for rapid backend diagnostics.

## Technology Stack

### Frontend
- Next.js 15+ (App Router)
- React
- TypeScript
- Tailwind CSS (Vanilla styling)
- Lucide React (Icons)
- Framer Motion (Micro-animations)

### Backend
- Node.js & Express REST API
- Winston Logging
- Pipedrive SDK

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can launch the backend TUI interface with:
```bash
node tui.js
```

## Recent Changes & Changelog

### Week of July 6, 2026 (v2.1 Universal Dashboard Refactor)

During this sprint, the application underwent a major architectural migration to a dynamic, connector-agnostic system. This decoupling makes it trivial to scale the interface to additional CRMs (like Passare or SRS) without replicating page-level code.

#### 1. Connector Hub & Registry
* **Central Landing Page (`/`):** Created a modern **Connector Hub** (`dashboard/src/app/page.tsx`) that serves as the gateway entry point, prompting users to choose their active CRM workspace.
* **API Connector Registry:** Developed a centralized endpoint (`/api/connectors`) that queries backend configurations and lists deployment statuses (Production Ready, Planned, etc.) dynamically.

#### 2. Next.js Dynamic Workspaces
* **Dynamic Routing Integration:** Restructured the Next.js `app` folder into dynamic routes (`/[connector]`).
* **Active Workspace Layout (`layout.tsx`):** Introduced a workspace layout wrapper that captures the active connector namespace and injects context down to all views.
* **Generalized Web Tools:** Migrated and generalized all existing tool pages to dynamically scope themselves under the selected connector context:
  * `/[connector]/page.tsx` (Dashboard view)
  * `/[connector]/wizard/page.tsx` (Guided onboarding flow)
  * `/[connector]/simulator/page.tsx` (Webhook payload simulation)
  * `/[connector]/mapping/page.tsx` (Universal Mapping Studio)
  * `/[connector]/docs/page.tsx` (API Documentation Portal)
  * `/[connector]/replay/page.tsx` (Webhook replay audit log)

#### 3. Component Reusability & Context Switching
* **Sidebar (`Sidebar.tsx`):** Updated to build links dynamically relative to the active workspace (e.g. `/gather/...` vs `/kindred/...`).
* **TopNav Switcher:** Injected a global **Connector Switcher** dropdown in the navigation header, allowing developers to switch workspaces on the fly.

#### 4. Terminal UI (TUI) Workspace Synchronization
* **TUI Workspace Sync (`tui.js`):** Redesigned the terminal startup screen to ask users to select a connector workspace, syncing local TUI tasks and logs with the active configuration.

#### 5. Codebase Maintenance Tools & JSX Fixes
* **Robust JSX Scripts:** Created helper utilities to clean up, refactor, and align React 19 JSX fragments across pages (`fix_jsx.js`, `fix_jsx_fragments.js`, `fix_jsx_robust.js`, `cleanup_pages.js`).
* **Test Suite Expansion:** Expanded backend integration tests in `src/tests/integration.test.js` to cover Gather nested layouts and skip conditions.

