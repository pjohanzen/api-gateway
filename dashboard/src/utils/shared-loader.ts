import fs from 'fs';
import path from 'path';

const PARENT_DIR = path.resolve(process.cwd(), '..');

export function getParentPath(...segments: string[]): string {
  return path.join(PARENT_DIR, ...segments);
}

export function loadJSONFile<T>(relativePath: string, defaultValue: T): T {
  try {
    const fullPath = getParentPath(relativePath);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      return JSON.parse(content) as T;
    }
  } catch (error) {
    console.error(`Error loading JSON file ${relativePath}:`, error);
  }
  return defaultValue;
}

export function saveJSONFile<T>(relativePath: string, data: T): void {
  try {
    const fullPath = getParentPath(relativePath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  } catch (error) {
    console.error(`Error saving JSON file ${relativePath}:`, error);
    throw error;
  }
}

export interface RequestHistoryEntry {
  requestId: string;
  timestamp: string;
  crm: string;
  endpoint: string;
  status: number;
  processingTimeMs: number;
  organizationId: number | null;
  personId: number | null;
  dealId: number | null;
  errorMessage: string | null;
  rawPayload: any;
  mappedPayload: any;
  validationResult: any;
  pipedriveResponse: any;
  attempts?: number;
}

export interface AppConfig {
  version: string;
  environment: string;
  defaultPort: number;
}

export interface PipedriveConfig {
  pipeline_id: number | null;
  stage_id: number | null;
  owner_id: number | null;
  duplicateStrategy: string[];
}

export interface KindredConfig {
  name: string;
  enabled: boolean;
  fieldMapping: Record<string, string>;
}

export function loadEnvVars(): Record<string, string> {
  const envPath = getParentPath('.env');
  const vars: Record<string, string> = {
    PORT: '3000',
    WEBHOOK_SECRET: 'my-super-secret',
    MOCK_PIPEDRIVE: 'false',
    PIPEDRIVE_DOMAIN: '',
    PIPEDRIVE_API_TOKEN: '',
  };
  try {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      const lines = content.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const idx = trimmed.indexOf('=');
          const key = trimmed.substring(0, idx).trim();
          const val = trimmed.substring(idx + 1).trim();
          vars[key] = val;
        }
      }
    }
  } catch (error) {
    console.error('Error loading parent .env variables:', error);
  }
  return vars;
}
