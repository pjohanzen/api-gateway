# FCA Integration Gateway v2.2 — Platform Documentation Portal

Welcome to the official developer documentation portal for the **FCA Integration Gateway**. The Gateway serves as the centralized translation layer between external Funeral Management Systems (CRMs) and FCA's internal CRM ecosystem (Pipedrive).

---

## 1. Platform Philosophy

### Why the Integration Gateway Exists

Upstream funeral home operations rely on a highly fragmented landscape of specialized CRM platforms (e.g., Gather, Passare, SRS, and Kindred). Each CRM operates on unique data models, webhook trigger systems, authorization schemas, and API formats. Directly coupling our downstream sales pipeline (Pipedrive) to multiple vendor architectures leads to:
* **Vendor Lock-in:** Changes in a vendor's API break core Pipedrive triggers.
* **Code Duplication:** Creating identical duplicate pipelines for each new partner.
* **Data Inconsistencies:** Downstream Pipedrive records become polluted with CRM-specific fields.

The **FCA Integration Gateway** addresses this by introducing a strict decoupling layer. It isolates external CRM differences by translating vendor-specific webhook payloads into a standardized **FCA Internal Model** (`FCAInternalModel`) before routing and synchronizing with downstream targets. 

Adding a new funeral CRM tomorrow does **not** change the gateway engine, the database schemas, or the downstream adapters; it simply requires implementing a single new **Connector Workspace**.

---

## 2. High-Level Platform Architecture

```mermaid
graph TD
    subgraph "External CRM Providers"
        Gather[Gather Webhook Endpoint] -->|POST /api/gather/new-case| Gateway
        Kindred[Kindred Webhook Endpoint] -->|POST /api/kindred/new-case| Gateway
        Passare[Passare Webhook Endpoint] -->|POST /api/passare/new-case| Gateway
        SRS[SRS Webhook Endpoint] -->|POST /api/srs/new-case| Gateway
    end

    subgraph "FCA Integration Gateway"
        Gateway{Express Router <br/> Port 3000} -->|1. Resolve Slug| Registry[Connector Registry]
        Registry -->|2. Instantiate| ActiveConnector[Active Connector Workspace]
        ActiveConnector -->|3. Validate & Map| CanonicalModel[FCA Internal Data Model]
    end

    subgraph "Downstream Adapter Layer"
        CanonicalModel -->|4. Synced Payload| Destination[Pipedrive Adapter Service]
        Destination -->|5. Organization Resolution| OrgResolve[Organization Matching & Dedup]
        Destination -->|6. Person Matching| PersonResolve[Person Matching & Dedup]
        Destination -->|7. Deal Provisioning| DealCreate[Pipeline Deal Creation]
    end

    subgraph "Operations Console"
        Dashboard[Next.js 15 Web Dashboard <br/> Port 3001] <--> Gateway
        TUI[Terminal UI Diagnostics <br/> tui.js] <--> Gateway
    end
```

---

## 3. Connector Workspace Architecture

The gateway is built on a modular **Connector Workspace** system. Every external CRM integration is encapsulated inside a self-contained directory under `src/connectors/`. 

Each workspace contains a strict interface mapping the unique webhook lifecycle of its associated CRM. By structuring the UI and CLI tools dynamically around this registry, the frontend web portal and terminal interfaces automatically discover, configure, and inspect any active connector workspace without duplicate layouts.

```mermaid
classDiagram
    class ConnectorRegistry {
        +getConnector(crmSlug)
        +listConnectors()
        +hasConnector(crmSlug)
    }
    class ConnectorInterface {
        <<interface>>
        +validate(rawPayload)
        +map(rawPayload)
        +normalize(mappedData)
        +transform(rawPayload)
        +metadata()
        +configuration()
        +health()
        +simulate()
    }
    class GatherConnector {
        +validate()
        +map()
        +normalize()
    }
    class KindredConnector {
        +validate()
        +map()
        +normalize()
    }
    ConnectorRegistry --> ConnectorInterface : Resolves
    GatherConnector ..|> ConnectorInterface : Implements
    KindredConnector ..|> ConnectorInterface : Implements
```

---

## 4. Webhook Request Execution Lifecycle

When an external webhook hits the Gateway, the request executes through the following strict chronological pipeline before syncing to Pipedrive:

```mermaid
graph TD
    Start[1. Incoming Webhook POST] --> Auth[2. Bearer Authentication]
    Auth -->|Valid Token| MatchCRM[3. Resolve Connector Workspace]
    Auth -->|Invalid| Err401[401 Unauthorized]
    
    MatchCRM --> ValPay[4. Payload Shape Validation]
    ValPay -->|Invalid Schema| Err400[400 Bad Request]
    
    ValPay --> MapCanonical[5. Execute Property Mapping]
    MapCanonical --> NormalizeModel[6. Normalize Fields to FCA Model]
    NormalizeModel --> BusinessRules[7. Apply Business Rules & Filters]
    
    BusinessRules -->|Passes Filters| OrgResolution[8. Resolve Organization in CRM]
    BusinessRules -->|Ignored Event| Success200[200 OK - Logged & Skipped]
    
    OrgResolution --> PersonDedup[9. Person Contact Deduplication]
    PersonDedup --> DealCreation[10. Deal Provisioning & Pipeline Mapping]
    
    DealCreation -->|Success| PipedriveSync[11. Pipedrive State Committed]
    PipedriveSync --> Success201[201 Created Response]
    
    Success201 --> LogTrace[12. Log Trace & Save History]
    Err400 --> LogTrace
    Err401 --> LogTrace
    
    LogTrace --> ReplayQueue[13. Replay Queue Retention]
```

---

## 5. FCA Canonical Internal Model

Every incoming webhook payload is converted into the strongly-typed **FCA Canonical Internal Model** before reaching downstream databases or Pipedrive adapters. This isolates downstream code from vendor specific structures (e.g. Gather Deceased structures vs Passare Family lists).

### Data Schema Definition

The model is defined by a standard JSON schema mapping a single funeral case:

```json
{
  "caseId": "GATH-99218",
  "firstName": "George",
  "lastName": "Davis",
  "email": "george.davis@example.com",
  "phone": "512-555-0199",
  "organization": "Grace Gardens Funeral Home",
  "address": "456 Oak Ave",
  "city": "Austin",
  "state": "TX",
  "zip": "78704",
  "serviceDate": "2026-07-20",
  "status": "New Case",
  "director": "Sarah Connor"
}
```

### Mapping Rationale
* **Deduplication Key:** The model uses `email` and `phone` as primary keys for deduplicating Person entries inside Pipedrive.
* **Organization Binding:** The `organization` string resolves to a Pipedrive organization ID. If not found, a new organization is created automatically to cluster cases.
* **Deal Pipeline:** The `caseId` serves as the correlation key ensuring that subsequent updates to a funeral case in the upstream CRM update the same Pipedrive Deal rather than duplicating it.

---

## 6. Connector Status Matrix

The following matrix documents the status, capabilities, and workspace coverage of all integrated connectors:

| Connector | Status | Authentication | Simulator | Mapping Studio | Replay Center | Production Environment |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Gather** | 🟢 Production MVP | Bearer Token | ✅ Supported | ✅ Fully Mapped | ✅ Supported | Staging & Production |
| **Kindred** | ⚪ Planned | Bearer Token | ❌ Unavailable | ❌ Planned | ✅ Core Supported | Local Development |
| **Passare** | ⚪ Planned | Bearer Token | ❌ Unavailable | ❌ Planned | ✅ Core Supported | Local Development |
| **SRS Computing**| ⚪ Planned | Bearer Token | ❌ Unavailable | ❌ Planned | ✅ Core Supported | Local Development |

---

## 7. Folder Structure

```
fca-integration-gateway/
├── config/                         # Dynamic JSON environment configurations
│   ├── app.json                    # Global gateway configuration
│   ├── gather.json                 # Gather connector configuration
│   └── kindred.json                # Kindred connector configuration
├── data/                           # Local database mocks and request logs
│   └── request_history.json        # Webhook replay history repository
├── dashboard/                      # Next.js 15 Admin UI Portal
│   ├── public/                     # Static UI assets
│   └── src/
│       ├── app/                    # App Router and Dynamic routes
│       │   ├── [connector]/        # Generic workspace-scoped tools
│       │   │   ├── docs/           # Stripe-style documentation site
│       │   │   ├── mapping/        # Visual mapping workspace
│       │   │   ├── replay/         # Replay queue inspector
│       │   │   └── simulator/      # Dynamic webhook simulation
│       │   └── page.tsx            # Main Connector Hub Entry Page
│       └── components/             # Reusable UI component library
├── docs/                           # SDK, Architecture, and Onboarding Guides
│   └── CONNECTOR_DEVELOPMENT.md    # Developer SDK Integration Manual
├── src/                            # Node.js Express Gateway Core Engine
│   ├── config/                     # Core environment loaders
│   ├── connectors/                 # CRM Connector Workspace Registry
│   │   ├── gather/                 # Gather connector workspace implementation
│   │   ├── generic/                # Universal fallback connector
│   │   └── index.js                # Connector Registry entry point
│   ├── controllers/                # Request controllers
│   ├── middleware/                 # Auth and security middlewares
│   ├── models/                     # Canonical model schemas
│   ├── routes/                     # Router endpoints
│   ├── services/                   # Downstream Pipedrive adapters
│   └── tests/                      # Integration test scripts
├── tui.js                          # Terminal UI diagnostics application
├── package.json                    # Project metadata & launch scripts
└── README.md                       # High-Level Platform Documentation
```

---

## 8. API Specifications & Endpoints

### 1. Ingestion Routes
All webhooks must target a specific connector route to execute.
* **Gather Webhook:** `POST /api/gather/new-case`
* **Kindred Webhook:** `POST /api/kindred/new-case`
* **Passare Webhook:** `POST /api/passare/new-case`
* **SRS Webhook:** `POST /api/srs/new-case`
* **Generic Fallback:** `POST /api/new-case`

### 2. Telemetry & Administration APIs
Used by the Dashboard and internal diagnostic services.
* **Connector Hub Status:** `GET /api/connectors`
* **Live Server Metrics:** `GET /api/stats`
* **Log History:** `GET /api/history`
* **Pipeline Integrity Test:** `POST /api/run-integration-test`

---

## 9. Security Specifications

* **Bearer Authentication:** All webhook endpoints require authentication via an HTTP Bearer header. The token matches the specific CRM's webhook secret configured inside the `config/` directory.
* **Secrets Isolation:** Connector secrets (webhook tokens and API keys) are kept in individual JSON configurations (e.g., `config/gather.json`) and loaded at runtime.
* **Secret Rotation:** Token configurations support hot-reloading. Updating a connector's secret in its JSON config updates the validation cache in-memory instantly without restarting the Express server.
* **Replay Protection & Auditing:** The gateway logs every transaction ID to `data/request_history.json`, enabling operators to audit payload traces and block malicious replay attempts.
* **Future HMAC Security:** The platform roadmap includes upgrading to HMAC SHA256 header signatures to verify payload payloads directly from partner servers.

---

## 10. API Versioning & Backward Compatibility

The gateway operates on a major-minor API release strategy:
* **Current Version:** `v1 (Express Engine: v1.6.0)`
* **Production Ingestion Route:** `/api/[connector]/new-case` maps to v1 architecture.
* **Roadmap Version:** `v2` will support batch operations and route modifications at `/api/v2/[connector]/cases`.
* **Backwards Compatibility Philosophy:** The Gateway guarantees that any v1 Connector implementation will remain functional as long as the parent registry is supported. Changes to the internal model are strictly additive.

---

## 11. Scaffolding CLI SDK Concept

To maximize Developer Experience, the platform roadmap details a scaffolding tool for rapid connector creation:

```bash
npm run create:connector
```

### Scaffolding Steps
1. Prompts the developer for:
   * **Connector Name** (e.g., "Halcyon")
   * **Authentication Protocol** (Bearer / HMAC / API-Key)
   * **Custom Ingestion Trigger Path** (e.g., `/new-case`)
2. Automatically generates the connector workspace files:
   * `src/connectors/halcyon/index.js` (Class template implementing the interface)
   * `config/halcyon.json` (Default configuration placeholder)
   * `src/connectors/halcyon/README.md` (Mapping references)
   * `src/tests/connectors/halcyon.test.js` (Integration template)
3. Registers the import dynamically inside `src/connectors/index.js`.

---

## 12. Management Portals

### 1. Next.js Web Dashboard
The **Web Admin Dashboard** (running on port `3001` in development) provides system-wide operational command controls:
* **Connector Hub (`/`):** Workspace selection console displaying connector versions, configurations, and status indicators.
* **Mapping Studio:** Interactive visual playground mapping upstream JSON schemas to standard keys.
* **Simulator:** Send mock requests to local webhook routing pipelines.
* **Replay Center:** View, compare, edit, and resubmit failed webhooks.
* **Developer Portal:** Interactive documentation and OpenAPI specs.

### 2. Terminal UI (TUI)
Run `npm run tui` in the console to launch the blessed terminal manager:
* Workspace selection dialog on startup to bind diagnostic monitoring.
* Live webhook payload simulator logging directly to console logs.
* Local latency metrics and error telemetry streams.

---

## 13. Getting Started

### Prerequisites
* Node.js v18+
* Local configuration `.env` file containing Pipedrive API keys (see `.env.example`).

### Launching the Ecosystem

1. **Install Dependencies:**
   ```bash
   npm install
   npm run install --prefix dashboard
   ```
2. **Start Backend Engine (Port 3000):**
   ```bash
   npm run dev
   ```
3. **Start Admin Dashboard (Port 3001):**
   ```bash
   npm run dashboard
   ```
4. **Launch Diagnostics console:**
   ```bash
   npm run tui
   ```

### Verification Tests
Run the automated pipeline tests:
```bash
npm test
```

---

## 14. Roadmap & Milestone History

* [x] **v1.0.0**: Initial Express integration engine
* [x] **v1.5.0**: Gather MVP integration mapping
* [x] **v2.0.0**: Next.js Workspace Layout Refactor
* [x] **v2.1.0**: Universal Dashboard workspaces routing
* [ ] **v2.2.0**: Advanced Replay Queue Postgres persistence
* [ ] **v2.3.0**: Kindred CRM integration launch
* [ ] **v2.4.0**: CLI scaffolding connector generation SDK

---

## 15. Changelog

See details of recent releases in the [Changelog section of the Docs](file:///c:/Users/princ/Documents/brandon/api/dashboard/README.md).
