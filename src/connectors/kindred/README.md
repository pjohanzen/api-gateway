# Kindred CRM Connector

## Overview

The Kindred connector transforms incoming Kindred CRM webhook payloads into the standard FCA internal data model before forwarding to the Pipedrive service layer.

## Endpoint

```
POST /api/kindred/new-case
POST /api/v1/kindred/new-case
```

## Authentication

```
Authorization: Bearer <WEBHOOK_SECRET>
```

## Payload Mapping

Field mapping is configurable via `config/kindred.json`. The `fieldMapping` object maps **source field paths** (from the Kindred payload) to **standard FCA field names**.

Nested fields are supported using dot notation:
```json
{
  "fieldMapping": {
    "caseId": "caseId",
    "firstName": "family.first_name",
    "lastName": "family.last_name",
    "email": "contact.email"
  }
}
```

## Standard FCA Object

Every Kindred payload is normalised into this shape before reaching Pipedrive:

```json
{
  "caseId": "string",
  "name": "string (firstName + lastName)",
  "email": "string",
  "phone": "string",
  "organization": "string (funeral home name)",
  "address": "string",
  "city": "string",
  "state": "string",
  "zip": "string",
  "serviceDate": "string (ISO date)",
  "status": "string",
  "director": "string"
}
```

## Required Fields

`caseId`, `firstName`, `lastName`, `email`, `phone`

## Configuration

Edit `config/kindred.json` to adjust:
- `enabled` — Enable/disable the connector
- `fieldMapping` — Map Kindred field names to FCA field names

## Extending

To add Kindred-specific validation rules, edit `validator.js` in this directory. The generic validator is called by default and can be extended without affecting other connectors.
