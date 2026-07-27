import { NextResponse } from 'next/server';
import os from 'os';
import { loadEnvVars, loadJSONFile, AppConfig } from '@/utils/shared-loader';

export const dynamic = 'force-dynamic';

export async function GET() {
  const envVars = loadEnvVars();
  const PORT = Number(envVars.PORT) || 3000;

  const appConfig = loadJSONFile<AppConfig>('config/app.json', {
    version: '1.1.0',
    environment: 'development',
    defaultPort: 3000
  });

  // Calculate system resource usage
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  const usedMemory = totalMemory - freeMemory;
  const memoryPercent = Number(((usedMemory / totalMemory) * 100).toFixed(1));

  // Compute CPU load
  const cpus = os.cpus();
  const cpuModel = cpus.length > 0 ? cpus[0].model : 'Unknown';
  const cpuCores = cpus.length;
  const cpuLoadAvg = os.loadavg(); // 1, 5, 15 minutes load averages
  const cpuPercent = Number(Math.min((cpuLoadAvg[0] / cpuCores) * 100, 100).toFixed(1));

  // Measure server latency and status
  let expressHealth = 'OFFLINE';
  let expressLatency = 0;
  
  const startTime = Date.now();
  try {
    const res = await fetch(`http://localhost:${PORT}/health`, { 
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(2000) 
    });
    if (res.ok) {
      expressHealth = 'ONLINE';
      expressLatency = Date.now() - startTime;
    }
  } catch (err) {
    // Offline
  }

  // Pipedrive Connection Health
  let pipedriveStatus = 'OFFLINE';
  let pipedriveLatency = 0;
  
  if (envVars.MOCK_PIPEDRIVE === 'true') {
    pipedriveStatus = 'MOCK_MODE';
  } else if (envVars.PIPEDRIVE_API_TOKEN) {
    const pdStartTime = Date.now();
    try {
      const pdRes = await fetch(`https://${envVars.PIPEDRIVE_DOMAIN}.pipedrive.com/api/v1/users?api_token=${envVars.PIPEDRIVE_API_TOKEN}`, {
        next: { revalidate: 0 },
        signal: AbortSignal.timeout(3000)
      });
      if (pdRes.ok) {
        pipedriveStatus = 'ONLINE';
        pipedriveLatency = Date.now() - pdStartTime;
      } else {
        pipedriveStatus = 'ERROR';
      }
    } catch (err) {
      pipedriveStatus = 'OFFLINE';
    }
  }

  // Mask sensitive variables
  const maskString = (str: string) => {
    if (!str) return '(unset)';
    if (str.length <= 8) return '***';
    return `${str.substring(0, 4)}...${str.substring(str.length - 4)}`;
  };

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    uptime: Math.round(process.uptime()),
    appVersion: appConfig.version,
    environment: appConfig.environment,
    system: {
      cpuModel,
      cpuCores,
      cpuUsagePercent: cpuPercent,
      loadAverage: cpuLoadAvg.map(l => Number(l.toFixed(2))),
      totalMemoryBytes: totalMemory,
      usedMemoryBytes: usedMemory,
      freeMemoryBytes: freeMemory,
      memoryUsagePercent: memoryPercent
    },
    services: {
      expressServer: {
        status: expressHealth,
        latencyMs: expressLatency,
        port: PORT
      },
      pipedriveApi: {
        status: pipedriveStatus,
        latencyMs: pipedriveLatency,
        domain: envVars.PIPEDRIVE_DOMAIN
      }
    },
    envVariables: {
      PORT: envVars.PORT,
      MOCK_PIPEDRIVE: envVars.MOCK_PIPEDRIVE,
      WEBHOOK_SECRET: maskString(envVars.WEBHOOK_SECRET),
      PIPEDRIVE_DOMAIN: envVars.PIPEDRIVE_DOMAIN,
      PIPEDRIVE_API_TOKEN: maskString(envVars.PIPEDRIVE_API_TOKEN)
    }
  });
}
