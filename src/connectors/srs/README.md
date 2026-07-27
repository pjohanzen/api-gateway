# SRS CRM Connector

## Status: Placeholder

This connector is reserved for future SRS CRM integration. The mapper currently returns a `501 Not Implemented` response.

## Endpoint

```
POST /api/srs/new-case
POST /api/v1/srs/new-case
```

## To Implement

1. Obtain the SRS webhook payload specification
2. Update `mapper.js` to transform SRS fields into the standard FCA object
3. Update `validator.js` with any SRS-specific validation rules
4. Add a `config/srs.json` field mapping configuration
5. Test via the TUI or cURL
