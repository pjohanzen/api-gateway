# Gather CRM Connector

## Status: Placeholder

This connector is reserved for future Gather CRM integration. The mapper currently returns a `501 Not Implemented` response.

## Endpoint

```
POST /api/gather/new-case
POST /api/v1/gather/new-case
```

## To Implement

1. Obtain the Gather webhook payload specification
2. Update `mapper.js` to transform Gather fields into the standard FCA object
3. Update `validator.js` with any Gather-specific validation rules
4. Add a `config/gather.json` field mapping configuration
5. Test via the TUI or cURL
