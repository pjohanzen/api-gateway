# Passare CRM Connector

## Status: Placeholder

This connector is reserved for future Passare CRM integration. The mapper currently returns a `501 Not Implemented` response.

## Endpoint

```
POST /api/passare/new-case
POST /api/v1/passare/new-case
```

## To Implement

1. Obtain the Passare webhook payload specification
2. Update `mapper.js` to transform Passare fields into the standard FCA object
3. Update `validator.js` with any Passare-specific validation rules
4. Add a `config/passare.json` field mapping configuration
5. Test via the TUI or cURL
