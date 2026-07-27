import { NextRequest, NextResponse } from 'next/server';
import { loadJSONFile, saveJSONFile, loadEnvVars, RequestHistoryEntry } from '@/utils/shared-loader';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search')?.toLowerCase() || '';
  const crm = searchParams.get('crm') || 'all';
  const status = searchParams.get('status') || 'all';
  const dateRange = searchParams.get('dateRange') || 'all';

  const history = loadJSONFile<RequestHistoryEntry[]>('data/request_history.json', []);

  // Filter requests
  let filtered = history.filter((entry) => {
    // 1. Search query match (Case Number, Org, Person, RequestID)
    if (search) {
      const matchSearch = 
        (entry.requestId || '').toLowerCase().includes(search) ||
        (entry.mappedPayload?.caseId || '').toLowerCase().includes(search) ||
        (entry.mappedPayload?.organization || '').toLowerCase().includes(search) ||
        (entry.mappedPayload?.name || '').toLowerCase().includes(search) ||
        (entry.errorMessage || '').toLowerCase().includes(search);
      if (!matchSearch) return false;
    }

    // 2. CRM filter match
    if (crm !== 'all') {
      if (entry.crm.toLowerCase() !== crm.toLowerCase()) return false;
    }

    // 3. Status filter match
    if (status !== 'all') {
      if (status === 'success') {
        if (entry.status < 200 || entry.status >= 300) return false;
      } else if (status === 'failed') {
        if (entry.status < 400) return false;
      } else if (status === 'unauthorized') {
        if (entry.status !== 401) return false;
      } else if (status === 'validation_error') {
        if (entry.status !== 400) return false;
      }
    }

    // 4. Date filter match
    if (dateRange !== 'all') {
      const entryTime = new Date(entry.timestamp).getTime();
      const now = Date.now();
      if (dateRange === 'today') {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        if (entryTime < todayStart.getTime()) return false;
      } else if (dateRange === 'yesterday') {
        const yesterdayStart = new Date();
        yesterdayStart.setDate(yesterdayStart.getDate() - 1);
        yesterdayStart.setHours(0, 0, 0, 0);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        if (entryTime < yesterdayStart.getTime() || entryTime >= todayStart.getTime()) return false;
      } else if (dateRange === '7days') {
        const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
        if (entryTime < sevenDaysAgo) return false;
      } else if (dateRange === '30days') {
        const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
        if (entryTime < thirtyDaysAgo) return false;
      }
    }

    return true;
  });

  return NextResponse.json({
    totalCount: history.length,
    filteredCount: filtered.length,
    history: filtered,
  });
}

export async function POST(req: NextRequest) {
  try {
    const { action, requestId } = await req.json();
    const history = loadJSONFile<RequestHistoryEntry[]>('data/request_history.json', []);
    const envVars = loadEnvVars();
    const PORT = Number(envVars.PORT) || 3000;

    if (action === 'delete') {
      if (!requestId) {
        return NextResponse.json({ success: false, error: 'requestId is required for delete' }, { status: 400 });
      }
      const updated = history.filter((e) => e.requestId !== requestId);
      saveJSONFile('data/request_history.json', updated);
      return NextResponse.json({ success: true, message: 'Request deleted from history.' });
    }

    if (action === 'retry') {
      if (!requestId) {
        return NextResponse.json({ success: false, error: 'requestId is required for retry' }, { status: 400 });
      }
      const entry = history.find((e) => e.requestId === requestId);
      if (!entry) {
        return NextResponse.json({ success: false, error: 'Request not found.' }, { status: 404 });
      }

      const result = await executeRetry(entry, PORT, envVars);

      // Update entry in history
      const attempts = (entry.attempts || 1) + 1;
      const updatedHistory = history.map((e) => {
        if (e.requestId === requestId) {
          return {
            ...e,
            attempts,
            status: result.status,
            errorMessage: result.success ? null : result.message,
            processingTimeMs: result.duration,
            pipedriveResponse: result.pipedriveResponse || e.pipedriveResponse,
            dealId: result.dealId || e.dealId,
            personId: result.personId || e.personId
          };
        }
        return e;
      });
      saveJSONFile('data/request_history.json', updatedHistory);

      return NextResponse.json({
        success: result.success,
        status: result.status,
        message: result.message,
        detail: result
      });
    }

    if (action === 'retry-all') {
      const failedEntries = history.filter((e) => e.status >= 400);
      if (failedEntries.length === 0) {
        return NextResponse.json({ success: true, message: 'No failed requests to retry.' });
      }

      const results = [];
      const updatedHistory = [...history];

      for (const entry of failedEntries) {
        const result = await executeRetry(entry, PORT, envVars);
        const attempts = (entry.attempts || 1) + 1;

        const idx = updatedHistory.findIndex((e) => e.requestId === entry.requestId);
        if (idx !== -1) {
          updatedHistory[idx] = {
            ...updatedHistory[idx],
            attempts,
            status: result.status,
            errorMessage: result.success ? null : result.message,
            processingTimeMs: result.duration,
            pipedriveResponse: result.pipedriveResponse || updatedHistory[idx].pipedriveResponse,
            dealId: result.dealId || updatedHistory[idx].dealId,
            personId: result.personId || updatedHistory[idx].personId
          };
        }
        results.push({ requestId: entry.requestId, success: result.success, status: result.status });
      }

      saveJSONFile('data/request_history.json', updatedHistory);
      return NextResponse.json({ success: true, message: `Retried ${failedEntries.length} requests.`, results });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error handling history action:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function executeRetry(entry: RequestHistoryEntry, port: number, envVars: Record<string, string>) {
  const startTime = Date.now();
  try {
    let path = entry.endpoint || `/api/${entry.crm || 'generic'}/new-case`;
    if (!path.startsWith('/')) {
      path = '/' + path;
    }

    let secret = envVars.WEBHOOK_SECRET || 'my-super-secret';
    try {
      const crmName = (entry.crm || '').toLowerCase();
      if (crmName && crmName !== 'generic') {
        const crmConfig = loadJSONFile<any>(`config/${crmName}.json`, null);
        if (crmConfig && crmConfig.secret) {
          secret = crmConfig.secret;
        }
      }
    } catch (e) {
      // ignore
    }

    const url = `http://localhost:${port}${path}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${secret}`
      },
      body: JSON.stringify(entry.rawPayload || {}),
      signal: AbortSignal.timeout(10000)
    });

    const duration = Date.now() - startTime;
    const status = response.status;
    const body = await response.json().catch(() => ({}));

    return {
      success: status >= 200 && status < 300,
      status,
      duration,
      message: body.message || body.error || (status >= 200 && status < 300 ? 'Success' : `HTTP ${status}`),
      dealId: body.dealId,
      personId: body.personId,
      pipedriveResponse: body.pipedriveResponse
    };
  } catch (error: any) {
    const duration = Date.now() - startTime;
    return {
      success: false,
      status: 500,
      duration,
      message: error.message || 'Connection timeout or network error'
    };
  }
}
