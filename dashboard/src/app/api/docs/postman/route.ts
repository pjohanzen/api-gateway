import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const postmanCollection = {
    info: {
      name: "FCA Funeral CRM Integration Gateway",
      description: "Postman Collection for integration with the FCA Integration Gateway webhooks.",
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    item: [
      {
        name: "Gather CRM Webhook Sync",
        request: {
          method: "POST",
          header: [
            {
              key: "Authorization",
              value: "Bearer {{WEBHOOK_SECRET}}",
              type: "text"
            },
            {
              key: "Content-Type",
              value: "application/json",
              type: "text"
            }
          ],
          body: {
            mode: "raw",
            raw: JSON.stringify({
              id: "GATH-99218",
              deceased: {
                firstName: "George",
                lastName: "Davis",
                email: "george.davis@example.com",
                phone: "512-555-0199"
              },
              location: {
                name: "Gather Funeral Home",
                address: "456 Oak Ave",
                city: "Austin",
                state: "TX",
                zip: "78704"
              },
              service: {
                date: "2026-07-20",
                director: "Sarah Connor"
              },
              status: "Arranging",
              triggerType: "At Need"
            }, null, 2)
          },
          url: {
            raw: "http://localhost:3000/api/gather/new-case",
            protocol: "http",
            host: ["localhost"],
            port: "3000",
            path: ["api", "gather", "new-case"]
          }
        }
      },
      {
        name: "Legacy Generic Webhook",
        request: {
          method: "POST",
          header: [
            {
              key: "Authorization",
              value: "Bearer {{WEBHOOK_SECRET}}",
              type: "text"
            },
            {
              key: "Content-Type",
              value: "application/json",
              type: "text"
            }
          ],
          body: {
            mode: "raw",
            raw: JSON.stringify({
              caseId: "CASE-12345",
              firstName: "John",
              lastName: "Doe",
              email: "john.doe@example.com",
              phone: "123-456-7890",
              funeralHome: "Grace Gardens",
              address: "123 Main St",
              city: "Austin",
              state: "TX",
              zip: "78701",
              serviceDate: "2026-08-15",
              caseStatus: "New Case",
              director: "Jane Smith"
            }, null, 2)
          },
          url: {
            raw: "http://localhost:3000/api/new-case",
            protocol: "http",
            host: ["localhost"],
            port: "3000",
            path: ["api", "new-case"]
          }
        }
      },
      {
        name: "Versioned Generic Webhook",
        request: {
          method: "POST",
          header: [
            {
              key: "Authorization",
              value: "Bearer {{WEBHOOK_SECRET}}",
              type: "text"
            },
            {
              key: "Content-Type",
              value: "application/json",
              type: "text"
            }
          ],
          body: {
            mode: "raw",
            raw: JSON.stringify({
              caseId: "CASE-V1-123",
              firstName: "John",
              lastName: "Doe",
              email: "john.doe@example.com",
              phone: "123-456-7890"
            }, null, 2)
          },
          url: {
            raw: "http://localhost:3000/api/v1/new-case",
            protocol: "http",
            host: ["localhost"],
            port: "3000",
            path: ["api", "v1", "new-case"]
          }
        }
      },
      {
        name: "Kindred CRM Webhook Sync (Future Connector)",
        request: {
          method: "POST",
          header: [
            {
              key: "Authorization",
              value: "Bearer {{WEBHOOK_SECRET}}",
              type: "text"
            },
            {
              key: "Content-Type",
              value: "application/json",
              type: "text"
            }
          ],
          body: {
            mode: "raw",
            raw: JSON.stringify({
              caseId: "KIND-100",
              firstName: "Kindred",
              lastName: "Person"
            }, null, 2)
          },
          url: {
            raw: "http://localhost:3000/api/kindred/new-case",
            protocol: "http",
            host: ["localhost"],
            port: "3000",
            path: ["api", "kindred", "new-case"]
          }
        }
      },
      {
        name: "Passare CRM Webhook Sync (Future Connector)",
        request: {
          method: "POST",
          header: [
            {
              key: "Authorization",
              value: "Bearer {{WEBHOOK_SECRET}}",
              type: "text"
            },
            {
              key: "Content-Type",
              value: "application/json",
              type: "text"
            }
          ],
          body: {
            mode: "raw",
            raw: JSON.stringify({
              caseId: "PASS-100",
              firstName: "Passare",
              lastName: "Person"
            }, null, 2)
          },
          url: {
            raw: "http://localhost:3000/api/passare/new-case",
            protocol: "http",
            host: ["localhost"],
            port: "3000",
            path: ["api", "passare", "new-case"]
          }
        }
      },
      {
        name: "SRS CRM Webhook Sync (Future Connector)",
        request: {
          method: "POST",
          header: [
            {
              key: "Authorization",
              value: "Bearer {{WEBHOOK_SECRET}}",
              type: "text"
            },
            {
              key: "Content-Type",
              value: "application/json",
              type: "text"
            }
          ],
          body: {
            mode: "raw",
            raw: JSON.stringify({
              caseId: "SRS-100",
              firstName: "SRS",
              lastName: "Person"
            }, null, 2)
          },
          url: {
            raw: "http://localhost:3000/api/srs/new-case",
            protocol: "http",
            host: ["localhost"],
            port: "3000",
            path: ["api", "srs", "new-case"]
          }
        }
      }
    ],
    event: [
      {
        listen: "prerequest",
        script: {
          type: "text/javascript",
          exec: [""]
        }
      },
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: [""]
        }
      }
    ],
    variable: [
      {
        key: "WEBHOOK_SECRET",
        value: "whsec_gather_7718FEqiz2JzVdBP4r90XRCK",
        type: "string"
      }
    ]
  };

  return new NextResponse(JSON.stringify(postmanCollection, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="fca-gateway-postman-collection.json"'
    }
  });
}
