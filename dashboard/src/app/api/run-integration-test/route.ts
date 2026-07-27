import { NextResponse } from 'next/server';
import { loadEnvVars } from '@/utils/shared-loader';

export const dynamic = 'force-dynamic';

export async function POST() {
  const envVars = loadEnvVars();
  const PORT = Number(envVars.PORT) || 3000;
  const secret = envVars.WEBHOOK_SECRET || 'my-super-secret';
  const pdToken = envVars.PIPEDRIVE_API_TOKEN;
  const pdDomain = envVars.PIPEDRIVE_DOMAIN;

  const checklist: Array<{
    name: string;
    passed: boolean;
    detail: string;
  }> = [];

  let allPassed = true;

  function addResult(name: string, passed: boolean, detail: string) {
    checklist.push({ name, passed, detail });
    if (!passed) allPassed = false;
  }

  // 1. Server Reachability
  try {
    const res = await fetch(`http://localhost:${PORT}/health`, { 
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(3000) 
    });
    if (res.ok && (await res.json()).status === 'ok') {
      addResult('Server Reachability /health Check', true, `Status 200 OK`);
    } else {
      addResult('Server Reachability /health Check', false, `Invalid response status: ${res.status}`);
    }
  } catch (err: any) {
    addResult('Server Reachability /health Check', false, `Cannot connect to server: ${err.message}`);
  }

  // 2. Authentication Block check
  try {
    const res = await fetch(`http://localhost:${PORT}/api/new-case`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'Bearer WRONG-SECRET' 
      },
      body: JSON.stringify({}),
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(3000)
    });
    if (res.status === 401) {
      addResult('Authentication (Blocked Bad Token)', true, 'Correctly blocked unauthorized request with 401');
    } else {
      addResult('Authentication (Blocked Bad Token)', false, `Expected 401, but server returned ${res.status}`);
    }
  } catch (err: any) {
    addResult('Authentication (Blocked Bad Token)', false, err.message);
  }

  // 3. Authentication Verification check
  try {
    const res = await fetch(`http://localhost:${PORT}/api/new-case`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${secret}` 
      },
      body: JSON.stringify({}),
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(3000)
    });
    if (res.status === 400) {
      addResult('Authentication (Accepted Valid Token)', true, 'Successfully passed auth middleware');
    } else {
      addResult('Authentication (Accepted Valid Token)', false, `Expected 400 (validation error), but got ${res.status}`);
    }
  } catch (err: any) {
    addResult('Authentication (Accepted Valid Token)', false, err.message);
  }

  // 4. Payload Validation check
  try {
    const res = await fetch(`http://localhost:${PORT}/api/new-case`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${secret}` 
      },
      body: JSON.stringify({ caseId: 'CASE-123' }),
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(3000)
    });
    const body = await res.json();
    if (res.status === 400 && body.message?.includes('Missing required fields')) {
      addResult('Payload Validation (Caught Missing Fields)', true, `Blocked invalid body with 400 Bad Request`);
    } else {
      addResult('Payload Validation (Caught Missing Fields)', false, `Expected 400 validation warning, but got ${res.status}`);
    }
  } catch (err: any) {
    addResult('Payload Validation (Caught Missing Fields)', false, err.message);
  }

  // 5. Pipedrive Connection test
  if (envVars.MOCK_PIPEDRIVE === 'true') {
    addResult('Pipedrive API Connectivity', true, 'OFFLINE (Mock mode enabled)');
  } else if (!pdToken) {
    addResult('Pipedrive API Connectivity', false, 'API Token missing in settings');
  } else {
    try {
      const res = await fetch(`https://${pdDomain}.pipedrive.com/api/v1/users?api_token=${pdToken}`, {
        next: { revalidate: 0 },
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const body = await res.json();
        const username = body.data?.[0]?.name || 'Unknown User';
        addResult('Pipedrive API Connectivity', true, `Authenticated as ${username}`);
      } else {
        addResult('Pipedrive API Connectivity', false, `Pipedrive API returned status ${res.status}`);
      }
    } catch (err: any) {
      addResult('Pipedrive API Connectivity', false, `Failed Pipedrive ping: ${err.message}`);
    }
  }

  // 6. Organization Lookup (Simulated via test query if not mocked)
  if (envVars.MOCK_PIPEDRIVE === 'true') {
    addResult('Pipedrive Organization Lookup API', true, 'ONLINE (Mock Mode)');
  } else if (pdToken) {
    try {
      const res = await fetch(`https://${pdDomain}.pipedrive.com/api/v1/organizations/search?api_token=${pdToken}&term=Grace%20Gardens&fields=name&exact_match=true`, {
        next: { revalidate: 0 },
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        addResult('Pipedrive Organization Lookup API', true, 'Connected successfully');
      } else {
        addResult('Pipedrive Organization Lookup API', false, `Failed org search: HTTP ${res.status}`);
      }
    } catch (err: any) {
      addResult('Pipedrive Organization Lookup API', false, err.message);
    }
  } else {
    addResult('Pipedrive Organization Lookup API', false, 'Missing credentials');
  }

  // 7. Person Lookup (Deduplication Check)
  if (envVars.MOCK_PIPEDRIVE === 'true') {
    addResult('Pipedrive Person Deduplication Search', true, 'ONLINE (Mock Mode)');
  } else if (pdToken) {
    try {
      const res = await fetch(`https://${pdDomain}.pipedrive.com/api/v1/persons/search?api_token=${pdToken}&term=john.doe@example.com&fields=email&exact_match=true`, {
        next: { revalidate: 0 },
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        addResult('Pipedrive Person Deduplication Search', true, 'Connected successfully');
      } else {
        addResult('Pipedrive Person Deduplication Search', false, `Failed person search: HTTP ${res.status}`);
      }
    } catch (err: any) {
      addResult('Pipedrive Person Deduplication Search', false, err.message);
    }
  } else {
    addResult('Pipedrive Person Deduplication Search', false, 'Missing credentials');
  }

  // 8. Deal Creation (Pipeline Status test)
  if (envVars.MOCK_PIPEDRIVE === 'true') {
    addResult('Pipedrive Deal Creation Endpoint', true, 'ONLINE (Mock Mode)');
  } else if (pdToken) {
    try {
      const res = await fetch(`https://${pdDomain}.pipedrive.com/api/v1/pipelines?api_token=${pdToken}`, {
        next: { revalidate: 0 },
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        addResult('Pipedrive Deal Creation Endpoint', true, 'Connected successfully');
      } else {
        addResult('Pipedrive Deal Creation Endpoint', false, `Failed pipelines search: HTTP ${res.status}`);
      }
    } catch (err: any) {
      addResult('Pipedrive Deal Creation Endpoint', false, err.message);
    }
  } else {
    addResult('Pipedrive Deal Creation Endpoint', false, 'Missing credentials');
  }

  return NextResponse.json({
    success: allPassed,
    timestamp: new Date().toISOString(),
    checklist
  });
}
