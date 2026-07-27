import { NextRequest, NextResponse } from 'next/server';
import { loadEnvVars } from '@/utils/shared-loader';

export async function POST(req: NextRequest) {
  try {
    const { type, crm, payload: customPayload } = await req.json();
    const envVars = loadEnvVars();
    const PORT = Number(envVars.PORT) || 3000;
    
    // Resolve dynamic authentication secret (global or connector specific)
    let secret = envVars.WEBHOOK_SECRET || 'my-super-secret';
    if (crm && crm !== 'generic' && crm !== 'legacy') {
      try {
        const { loadJSONFile } = require('@/utils/shared-loader');
        const crmConfig = loadJSONFile<any>(`config/${crm.toLowerCase()}.json`, null);
        if (crmConfig && crmConfig.secret) {
          secret = crmConfig.secret;
        }
      } catch (e) {
        // ignore
      }
    }

    // Construct target URL based on crm slug
    let endpoint = `/api/new-case`;
    if (crm && crm !== 'generic' && crm !== 'legacy') {
      endpoint = `/api/${crm.toLowerCase()}/new-case`;
    }

    const targetUrl = `http://localhost:${PORT}${endpoint}`;

    // 1. Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${secret}`
    };

    if (type === 'invalid_auth') {
      headers['Authorization'] = `Bearer WRONG-${secret}`;
    }

    // 2. Prepare payload
    let payload: Record<string, any> = {};
    if (type === 'custom') {
      payload = customPayload || {};
    } else if (type === 'valid') {
      if (crm === 'gather') {
        payload = {
          id: `GATH-${Math.floor(Math.random() * 90000) + 10000}`,
          deceased: {
            firstName: 'George',
            lastName: `Davis-${Math.floor(Math.random() * 100)}`,
            email: `george.davis.${Math.floor(Math.random() * 1000)}@example.com`,
            phone: '512-555-0199'
          },
          location: {
            name: 'Gather Funeral Home',
            address: '456 Oak Ave',
            city: 'Austin',
            state: 'TX',
            zip: '78704'
          },
          service: {
            date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            director: 'Sarah Connor'
          },
          status: 'Arranging',
          triggerType: 'At Need'
        };
      } else {
        payload = {
          caseId: `CASE-${Math.floor(Math.random() * 90000) + 10000}`,
          firstName: 'WebDashboard',
          lastName: `Test-${Math.floor(Math.random() * 100)}`,
          email: `dashboard.test.${Math.floor(Math.random() * 1000)}@example.com`,
          phone: '+1-555-999-8888',
          address: '789 Dashboard Way',
          city: 'Austin',
          state: 'TX',
          zip: '78701',
          funeralHome: 'Grace Gardens',
          director: 'Web Operations Panel',
          serviceDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          caseStatus: 'New Case'
        };
      }
    } else if (type === 'missing') {
      if (crm === 'gather') {
        payload = {
          id: 'GATH-FAIL',
          deceased: {
            firstName: 'Incomplete'
          }
        };
      } else {
        payload = {
          caseId: 'CASE-FAIL',
          firstName: 'Incomplete'
        };
      }
    }

    // 3. Dispatch post request
    const startTime = Date.now();
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      next: { revalidate: 0 }
    });

    const duration = Date.now() - startTime;
    const status = res.status;
    const statusText = res.statusText;
    
    let responseData = null;
    try {
      responseData = await res.json();
    } catch (e) {
      responseData = await res.text();
    }

    return NextResponse.json({
      success: res.status < 300,
      url: targetUrl,
      status,
      statusText,
      durationMs: duration,
      payload,
      response: responseData
    });
  } catch (error: any) {
    console.error('Failed to trigger webhook:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
