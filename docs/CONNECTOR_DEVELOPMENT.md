# Connector SDK Development Manual — FCA Integration Gateway

Welcome to the **FCA Integration Gateway Connector SDK Developer Manual**. This guide documents the architecture, lifecycle, and coding standards for developing and deploying new CRM Connectors.

---

## 1. How Connectors Work

Connectors act as modular adapters. They intercept vendor-specific webhook structures from upstream funeral home management systems and translate them into a standardized, canonical format that the core Gateway Engine uses to interact with Pipedrive.

A connector does **not** handle server routing, Winston logger transport configurations, or direct API communication with Pipedrive. It is purely a **pure data transformation layer** exposing a standard contract.

```
[Upstream CRM Webhook]
        │ (Raw JSON payload)
        ▼
[Ingestion Route: POST /api/[connector]/new-case]
        │ (Authorization Verified)
        ▼
[Connector Workspace: transform()]
   ├── validate()   --> Rejects malformed payload structure
   ├── map()        --> Restructures to canonical schema keys
   └── normalize()  --> Validates formatting (dates, phone numbers, etc.)
        │
        ▼ (Canonical FCAInternalModel object)
[Pipedrive Service Adapter] --> Organization/Person matching --> Deal created
```

---

## 2. Connector Integration Lifecycle

When developing a new connector integration, it progresses through a strict, phased lifecycle:

```mermaid
stateDiagram-v2
    [*] --> Scaffold : 1. Scaffold Workspace
    Scaffold --> Implement : 2. Implement Interface
    Implement --> Register : 3. Register Slug
    Register --> Configure : 4. Define Config File
    Configure --> Test : 5. Run Integration Suite
    Test --> Deploy : 6. Staging & Production Rollout
    Deploy --> [*]
```

1. **Scaffold:** Create a new folder under `src/connectors/[crm-slug]`.
2. **Implement:** Implement the 7 core interface methods in `index.js`.
3. **Register:** Add the slug and index.js mapping inside the central registry at `src/connectors/index.js`.
4. **Configure:** Define local settings, trigger rules, and auth secrets inside `config/[crm-slug].json`.
5. **Test:** Add and execute integration test suites using the native runner.
6. **Deploy:** Roll out configuration files and environment secrets to the target cluster.

---

## 3. Directory Structure & Naming Conventions

All connectors must be located inside the `src/connectors/` folder.

### Folder Structure Template

```
src/connectors/[crm-slug]/
├── index.js                    # Connector entry point implementing the contract
├── mapper.js                   # JSON mapping logic (recommended split)
├── validator.js                # Schema and shape validation (recommended split)
└── README.md                   # CRM specific notes (API links, test payloads)
```

### Conventions
* **CRM Slug:** Use lowercase, alphanumeric strings only. Avoid spaces, dashes, or special characters (e.g., use `gather`, not `Gather` or `gather-crm`).
* **Trigger Path:** The slug defines the Express ingestion endpoint: `/api/[crm-slug]/new-case`.
* **Config Matching:** A matching JSON config file must exist in the root configuration directory: `config/[crm-slug].json`.

---

## 4. The Connector Interface Contract

Every connector must export an object in its entry point (`src/connectors/[crm-slug]/index.js`) matching the following interface:

```javascript
module.exports = {
  validate(rawPayload),
  map(rawPayload),
  normalize(mappedData),
  transform(rawPayload),
  metadata(),
  configuration(),
  health(),
  simulate() // optional
};
```

### 1. `validate(rawPayload)`
* **Responsibility:** Asserts that the incoming payload has the correct schema, required fields, and trigger types for the CRM.
* **Return:** `{ success: boolean, errors?: string[] }`
* **Example:**
  ```javascript
  validate(payload) {
    const errors = [];
    if (!payload.id) errors.push("Missing case ID ('id')");
    if (!payload.deceased) errors.push("Missing deceased object ('deceased')");
    return { success: errors.length === 0, errors };
  }
  ```

### 2. `map(rawPayload)`
* **Responsibility:** Restructures the raw nested JSON payload of the CRM into flat, standard FCA model property keys.
* **Return:** `{Object}` Mapped payload keys.
* **Example:**
  ```javascript
  map(payload) {
    return {
      caseId: payload.id,
      firstName: payload.deceased?.firstName || '',
      lastName: payload.deceased?.lastName || '',
      email: payload.deceased?.email || '',
      phone: payload.deceased?.phone || '',
      organization: payload.location?.name || '',
      // ... rest of keys
    };
  }
  ```

### 3. `normalize(mappedData)`
* **Responsibility:** Cleans, formats, and normalizes mapped fields (e.g., standardizes phone formats, parses dates to ISO format, trims strings).
* **Return:** `{Object}` Fully normalized FCA Internal Model payload.
* **Example:**
  ```javascript
  normalize(data) {
    return {
      ...data,
      phone: data.phone.replace(/[^0-9+]/g, ''), // Standardize phone
      serviceDate: data.serviceDate ? new Date(data.serviceDate).toISOString().split('T')[0] : ''
    };
  }
  ```

### 4. `transform(rawPayload)`
* **Responsibility:** Executes `validate()`, `map()`, and `normalize()` in sequence.
* **Return:** `{Object}` Standardized FCA Internal Model.
* **Example:**
  ```javascript
  transform(rawPayload) {
    const val = this.validate(rawPayload);
    if (!val.success) {
      throw new Error(`Validation failed: ${val.errors.join(', ')}`);
    }
    const mapped = this.map(rawPayload);
    return this.normalize(mapped);
  }
  ```

### 5. `metadata()`
* **Responsibility:** Returns identification and status details about the connector.
* **Return:** `{Object}` `{ id, name, version, status, description }`
* **Example:**
  ```javascript
  metadata() {
    return {
      id: "halcyon",
      name: "Halcyon CRM",
      version: "1.0.0",
      status: "Planned",
      description: "Syncs Halcyon cases with FCA pipelines"
    };
  }
  ```

### 6. `configuration()`
* **Responsibility:** Reads configurations from the connector's config file (e.g. `config/[slug].json`).
* **Return:** `{Object}` Configuration parameters.
* **Example:**
  ```javascript
  configuration() {
    try {
      return require(`../../../../config/${this.metadata().id}.json`);
    } catch (e) {
      return { enabled: false, secret: '' };
    }
  }
  ```

### 7. `health()`
* **Responsibility:** Runs internal connectivity or runtime readiness checks for the connector workspace.
* **Return:** `{ success: boolean, message: string }`

---

## 5. Registering a Connector

To register your new connector workspace with the Gateway Engine:
1. Open [src/connectors/index.js](file:///c:/Users/princ/Documents/brandon/api/src/connectors/index.js).
2. Import the index file inside the `connectors` registry object:
   ```javascript
   const connectors = {
     generic: require('./generic'),
     gather: require('./gather'),
     kindred: require('./kindred'),
     passare: require('./passare'),
     srs: require('./srs'),
     halcyon: require('./halcyon'), // Add your new connector here
   };
   ```

The Express router will dynamically expose the ingestion endpoint `/api/halcyon/new-case` and the Next.js Dashboard and TUI will automatically render the new workspace controls.

---

## 6. How to Test a Connector

### 1. Writing Integration Tests
Add your connector test cases to [src/tests/integration.test.js](file:///c:/Users/princ/Documents/brandon/api/src/tests/integration.test.js). A standard test verify:
* Successful payload validation, mapping, and translation.
* Unauthorized access handling (missing Bearer header).
* Skipping logic based on configuration triggers (e.g., active trigger filter type checks).

Example test snippet:
```javascript
test('POST /api/halcyon/new-case - valid payload creates case in Pipedrive', async () => {
  const res = await fetch(`${baseUrl}/api/halcyon/new-case`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-secret'
    },
    body: JSON.stringify({ /* raw payload mock */ })
  });
  assert.strictEqual(res.status, 201);
  const body = await res.json();
  assert.strictEqual(body.success, true);
});
```

### 2. Running the Test Suite
Execute the test runner in the workspace root:
```bash
npm test
```

---

## 7. How to Debug a Connector

### 1. Utilizing the Web Simulator
* Start the Gateway and Dashboard servers.
* Choose your connector workspace in the Connector Hub.
* Navigate to the **Payload Simulator** tool.
* Dispatch mock JSON structures. The dashboard will print direct terminal outputs and validation traces instantly.

### 2. Inspecting Request Replay Logs
* Review failed transactions inside the **Replay Center**.
* Inspect the differences between the raw incoming payload and the mapped model fields in real-time.
* Edit payload parameters directly in the UI and resubmit to test mapping adjustments without restarting backend servers.

### 3. Server Logging
* Logs are streamed to standard out (Console) and persisted to local files at `src/logs/error.log`.
* Set environment levels to `debug` inside your `.env` to capture detailed registry and mapping trace logs:
  ```env
  LOG_LEVEL=debug
  ```
