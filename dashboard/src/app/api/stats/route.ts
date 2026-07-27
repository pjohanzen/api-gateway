import { NextResponse } from 'next/server';
import os from 'os';
import { 
  loadJSONFile, 
  loadEnvVars, 
  RequestHistoryEntry, 
  AppConfig, 
  KindredConfig 
} from '@/utils/shared-loader';

export const dynamic = 'force-dynamic';

export async function GET() {
  const envVars = loadEnvVars();
  const PORT = Number(envVars.PORT) || 3000;

  // 1. Get configurations
  const appConfig = loadJSONFile<AppConfig>('config/app.json', {
    version: '2.0.0',
    environment: 'development',
    defaultPort: 3000
  });

  const kindredConfig = loadJSONFile<any>('config/kindred.json', {
    name: 'Kindred',
    enabled: false,
    secret: '',
    fieldMapping: {}
  });

  const gatherConfig = loadJSONFile<any>('config/gather.json', {
    name: 'Gather',
    enabled: true,
    secret: 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK',
    fieldMapping: {}
  });

  const passareConfig = loadJSONFile<any>('config/passare.json', {
    name: 'Passare',
    enabled: false,
    secret: '',
    fieldMapping: {}
  });

  const srsConfig = loadJSONFile<any>('config/srs.json', {
    name: 'SRS',
    enabled: false,
    secret: '',
    fieldMapping: {}
  });

  // 2. Fetch history and compute request statistics
  const history = loadJSONFile<RequestHistoryEntry[]>('data/request_history.json', []);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const todayEntries = history.filter((e) => new Date(e.timestamp) >= todayStart);
  const successfulToday = todayEntries.filter((e) => e.status >= 200 && e.status < 300).length;
  const failedToday = todayEntries.filter((e) => e.status >= 400).length;

  const totalTimeToday = todayEntries.reduce((sum, e) => sum + (e.processingTimeMs || 0), 0);
  const avgResponseTimeMs = todayEntries.length > 0 
    ? Math.round(totalTimeToday / todayEntries.length) 
    : 0;

  // 3. Check Server & Pipedrive Status
  let serverStatus = 'OFFLINE';
  let pipedriveStatus = 'OFFLINE';

  try {
    const serverRes = await fetch(`http://localhost:${PORT}/health`, { 
      next: { revalidate: 0 }, 
      signal: AbortSignal.timeout(2000) 
    });
    if (serverRes.ok) {
      serverStatus = 'ONLINE';
    }
  } catch (err) {
    // offline
  }

  // Pipedrive status check - mock or actual users query
  if (envVars.MOCK_PIPEDRIVE === 'true') {
    pipedriveStatus = 'MOCK_MODE';
  } else if (serverStatus === 'ONLINE' && envVars.PIPEDRIVE_API_TOKEN) {
    try {
      const pdRes = await fetch(`https://${envVars.PIPEDRIVE_DOMAIN}.pipedrive.com/api/v1/users?api_token=${envVars.PIPEDRIVE_API_TOKEN}`, {
        next: { revalidate: 0 },
        signal: AbortSignal.timeout(3000)
      });
      if (pdRes.ok) {
        pipedriveStatus = 'ONLINE';
      } else {
        pipedriveStatus = 'ERROR';
      }
    } catch (err) {
      pipedriveStatus = 'OFFLINE';
    }
  }

  // 4. Memory/CPU usage metrics
  const freeMem = os.freemem();
  const totalMem = os.totalmem();
  const memoryUsagePercent = Number((((totalMem - freeMem) / totalMem) * 100).toFixed(1));

  // Compute CPU load (simple load average over 1 min / num CPUs)
  const cpus = os.cpus().length;
  const loadAvg = os.loadavg()[0]; // 1 minute load average
  const cpuUsagePercent = Number(Math.min((loadAvg / cpus) * 100, 100).toFixed(1));

  // 5. Build response payload
  return NextResponse.json({
    status: {
      server: serverStatus,
      pipedrive: pipedriveStatus,
      environment: envVars.MOCK_PIPEDRIVE === 'true' ? `${appConfig.environment} (mock)` : appConfig.environment,
      version: appConfig.version,
      port: PORT,
    },
    metrics: {
      memoryUsage: memoryUsagePercent,
      cpuUsage: cpuUsagePercent,
      requestsToday: todayEntries.length,
      successfulRequests: successfulToday,
      failedRequests: failedToday,
      avgResponseTimeMs: avgResponseTimeMs,
    },
    connectedCrms: {
      kindred: kindredConfig.enabled,
      gather: gatherConfig.enabled,
      passare: passareConfig.enabled,
      srs: srsConfig.enabled
    },
    queues: {
      retry: 0,
      deadLetter: 0
    },
    gatewayHealth: {
      pipeline: 'Healthy',
      destinationAdapter: pipedriveStatus === 'ONLINE' ? 'Healthy' : (pipedriveStatus === 'MOCK_MODE' ? 'Warning' : 'Offline'),
      connectorRegistry: 'Healthy',
      workspace: 'Healthy',
      overall: serverStatus === 'ONLINE' ? 'Healthy' : 'Offline'
    },
    recentActivity: history.slice(0, 10).map((e) => ({
      requestId: e.requestId,
      timestamp: e.timestamp,
      crm: e.crm,
      endpoint: e.endpoint,
      status: e.status,
      duration: e.processingTimeMs,
      error: e.errorMessage,
      details: {
        organization: e.mappedPayload?.organization || 'None',
        person: e.mappedPayload?.name || 'None',
        deal: e.dealId ? `Deal #${e.dealId}` : 'None'
      }
    }))
  });
}
