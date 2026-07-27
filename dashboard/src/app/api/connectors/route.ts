import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const connectorsDir = path.resolve(process.cwd(), '..', 'src', 'connectors');
  const connectors: any[] = [];
  
  if (fs.existsSync(connectorsDir)) {
    const entries = fs.readdirSync(connectorsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const slug = entry.name;
        const configPath = path.join(connectorsDir, slug, 'config.json');
        
        let config: any = {};
        if (fs.existsSync(configPath)) {
          try {
            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
          } catch (e) {
            // ignore
          }
        } else {
          // Fallback to legacy config directory
          const legacyConfigPath = path.resolve(process.cwd(), '..', 'config', `${slug}.json`);
          if (fs.existsSync(legacyConfigPath)) {
            try {
              config = JSON.parse(fs.readFileSync(legacyConfigPath, 'utf8'));
            } catch (e) {
              // ignore
            }
          }
        }
        
        // Extract version object
        const versionData = config.version || {
          current: "1.0",
          supported: "1.x",
          releaseDate: "2024",
          status: config.enabled === false ? "Planned" : "Production",
          compatibility: "v2.0+"
        };
        const version = typeof versionData === 'string' ? { current: versionData, status: config.enabled === false ? "Planned" : "Production" } : versionData;
        
        // Extract capabilities
        const capabilities = config.capabilities || ["webhooks", "mapping", "retryQueue"];
        
        connectors.push({
          id: slug,
          name: config.name || slug,
          status: version.status,
          description: config.description || `Integration for ${config.name || slug}.`,
          version: version.current,
          capabilities,
          isReady: config.enabled === true,
          enabled: config.enabled === true,
          placeholder: config.enabled !== true
        });
      }
    }
  }

  return NextResponse.json({ connectors });
}
