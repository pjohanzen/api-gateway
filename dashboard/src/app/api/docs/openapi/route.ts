import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const openApiSpec = {
    openapi: "3.0.3",
    info: {
      title: "FCA Funeral CRM Integration Gateway",
      description: "Production API gateway linking funeral home case management CRMs (primarily Gather) to Pipedrive CRM. Kindred, Passare, and SRS are planned future integrations.",
      version: "2.0.0",
      contact: {
        name: "Gateway Administrator Support",
        email: "admin@fca-funeral-gateway.local"
      }
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Local Express Webhook Engine"
      }
    ],
    paths: {
      "/api/gather/new-case": {
        post: {
          summary: "Gather CRM Webhook Sync Target",
          description: "Production connector endpoint for Gather. Maps nested Gather payloads using config/gather.json. Supports trigger filtering based on triggerType/event fields.",
          security: [
            {
              BearerAuth: []
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/GatherPayload"
                }
              }
            }
          },
          responses: {
            "201": {
              description: "Mapped and Synced successfully",
              content: {
                "application/json": {
                  example: {
                    success: true,
                    message: "Person and Deal created successfully",
                    crm: "Gather",
                    personId: 12345,
                    dealId: 67890
                  }
                }
              }
            },
            "200": {
              description: "Skipped due to trigger type filtering configuration",
              content: {
                "application/json": {
                  example: {
                    success: true,
                    message: "Webhook received but ignored due to trigger type filtering (configured: At Need, received: Arrangement Conference)",
                    skipped: true
                  }
                }
              }
            },
            "400": {
              description: "Validation failed (missing required mapping paths)",
              content: {
                "application/json": {
                  example: {
                    success: false,
                    message: "Missing required fields: lastName, email, phone"
                  }
                }
              }
            },
            "401": {
              description: "Unauthorized (invalid or missing secret token)",
              content: {
                "application/json": {
                  example: {
                    success: false,
                    message: "Unauthorized — invalid token"
                  }
                }
              }
            },
            "403": {
              description: "Gather Connector disabled in configurations",
              content: {
                "application/json": {
                  example: {
                    success: false,
                    message: "CRM connector \"Gather\" is disabled"
                  }
                }
              }
            }
          }
        }
      },
      "/api/new-case": {
        post: {
          summary: "Generic Webhook (Legacy v1.0)",
          description: "Receives case data in generic flat payload format and synchronises with Pipedrive.",
          security: [
            {
              BearerAuth: []
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/CasePayload"
                }
              }
            }
          },
          responses: {
            "201": {
              description: "Sync Successful"
            }
          }
        }
      },
      "/api/kindred/new-case": {
        post: {
          summary: "Kindred CRM webhook mapping target (Future Connector)",
          description: "Planned target for Kindred integration webhooks.",
          security: [
            {
              BearerAuth: []
            }
          ],
          responses: {
            "501": {
              description: "Planned future integration — returns 501 Not Implemented"
            }
          }
        }
      },
      "/api/passare/new-case": {
        post: {
          summary: "Passare CRM webhook mapping target (Future Connector)",
          description: "Planned target for Passare integration webhooks.",
          security: [
            {
              BearerAuth: []
            }
          ],
          responses: {
            "501": {
              description: "Planned future integration — returns 501 Not Implemented"
            }
          }
        }
      },
      "/api/srs/new-case": {
        post: {
          summary: "SRS CRM webhook mapping target (Future Connector)",
          description: "Planned target for SRS integration webhooks.",
          security: [
            {
              BearerAuth: []
            }
          ],
          responses: {
            "501": {
              description: "Planned future integration — returns 501 Not Implemented"
            }
          }
        }
      }
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Use the Webhook Secret key generated in configuration. Pass inside Authorization header: Bearer <Secret>"
        }
      },
      schemas: {
        GatherPayload: {
          type: "object",
          required: ["id", "deceased"],
          properties: {
            id: {
              type: "string",
              description: "Unique Gather case ID",
              example: "GATH-99218"
            },
            deceased: {
              type: "object",
              required: ["firstName", "lastName", "email", "phone"],
              properties: {
                firstName: { type: "string", example: "George" },
                lastName: { type: "string", example: "Davis" },
                email: { type: "string", format: "email", example: "george.davis@example.com" },
                phone: { type: "string", example: "512-555-0199" }
              }
            },
            location: {
              type: "object",
              properties: {
                name: { type: "string", example: "Gather Funeral Home" },
                address: { type: "string", example: "456 Oak Ave" },
                city: { type: "string", example: "Austin" },
                state: { type: "string", example: "TX" },
                zip: { type: "string", example: "78704" }
              }
            },
            service: {
              type: "object",
              properties: {
                date: { type: "string", format: "date", example: "2026-07-20" },
                director: { type: "string", example: "Sarah Connor" }
              }
            },
            status: {
              type: "string",
              example: "Arranging"
            },
            triggerType: {
              type: "string",
              description: "Timing configuration trigger value",
              example: "At Need"
            }
          }
        },
        CasePayload: {
          type: "object",
          required: [
            "caseId",
            "firstName",
            "lastName",
            "email",
            "phone"
          ],
          properties: {
            caseId: {
              type: "string",
              description: "Unique file/case identifier from CRM",
              example: "CASE-12345"
            },
            firstName: {
              type: "string",
              description: "Client/Deceased First Name",
              example: "John"
            },
            lastName: {
              type: "string",
              description: "Client/Deceased Last Name",
              example: "Doe"
            },
            email: {
              type: "string",
              format: "email",
              description: "Email address used for deduplication search matching",
              example: "john.doe@example.com"
            },
            phone: {
              type: "string",
              description: "Primary contact phone",
              example: "123-456-7890"
            },
            funeralHome: {
              type: "string",
              description: "Funeral home facility name",
              example: "Grace Gardens"
            },
            address: {
              type: "string",
              example: "123 Main St"
            },
            city: {
              type: "string",
              example: "Austin"
            },
            state: {
              type: "string",
              example: "TX"
            },
            zip: {
              type: "string",
              example: "78701"
            },
            serviceDate: {
              type: "string",
              format: "date",
              example: "2026-08-15"
            },
            caseStatus: {
              type: "string",
              example: "New Case"
            },
            director: {
              type: "string",
              example: "Jane Smith"
            }
          }
        }
      }
    }
  };

  return new NextResponse(JSON.stringify(openApiSpec, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="fca-gateway-openapi.json"'
    }
  });
}
