import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { 
  loadJSONFile, 
  saveJSONFile, 
  loadEnvVars, 
  getParentPath, 
  AppConfig, 
  PipedriveConfig, 
  KindredConfig 
} from '@/utils/shared-loader';

export const dynamic = 'force-dynamic';

// GET config settings
export async function GET() {
  const envVars = loadEnvVars();

  const appConfig = loadJSONFile<AppConfig>('config/app.json', {
    version: '1.5.0',
    environment: 'development',
    defaultPort: 3000
  });

  const pipedriveConfig = loadJSONFile<PipedriveConfig>('config/pipedrive.json', {
    pipeline_id: null,
    stage_id: null,
    owner_id: null,
    duplicateStrategy: ['email']
  });

  const kindredConfig = loadJSONFile<any>('config/kindred.json', {
    name: 'Kindred',
    enabled: true,
    secret: '',
    fieldMapping: {}
  });

  const gatherConfig = loadJSONFile<any>('config/gather.json', {
    name: 'Gather',
    enabled: true,
    secret: 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK',
    fieldMapping: {
      caseId: 'id',
      firstName: 'deceased.firstName',
      lastName: 'deceased.lastName',
      email: 'deceased.email',
      phone: 'deceased.phone',
      funeralHome: 'location.name',
      director: 'service.director',
      serviceDate: 'service.date',
      caseStatus: 'status',
      address: 'location.address',
      city: 'location.city',
      state: 'location.state',
      zip: 'location.zip'
    },
    triggerType: 'At Need',
    pipeline_id: null,
    stage_id: null,
    owner_id: null,
    duplicateStrategy: ['email']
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

  return NextResponse.json({
    app: appConfig,
    pipedrive: pipedriveConfig,
    kindred: kindredConfig,
    gather: gatherConfig,
    passare: passareConfig,
    srs: srsConfig,
    env: {
      PORT: envVars.PORT,
      WEBHOOK_SECRET: envVars.WEBHOOK_SECRET,
      MOCK_PIPEDRIVE: envVars.MOCK_PIPEDRIVE,
      PIPEDRIVE_DOMAIN: envVars.PIPEDRIVE_DOMAIN,
      PIPEDRIVE_API_TOKEN: envVars.PIPEDRIVE_API_TOKEN
    }
  });
}

// POST config settings (Save modifications)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Update app.json if provided
    if (body.app) {
      const current = loadJSONFile<AppConfig>('config/app.json', {
        version: '1.1.0',
        environment: 'development',
        defaultPort: 3000
      });
      const updated = { ...current, ...body.app };
      saveJSONFile('config/app.json', updated);
    }

    // 2. Update pipedrive.json if provided
    if (body.pipedrive) {
      const current = loadJSONFile<PipedriveConfig>('config/pipedrive.json', {
        pipeline_id: null,
        stage_id: null,
        owner_id: null,
        duplicateStrategy: ['email']
      });
      const updated = { ...current, ...body.pipedrive };
      saveJSONFile('config/pipedrive.json', updated);
    }

    // 3. Update kindred.json if provided
    if (body.kindred) {
      const current = loadJSONFile<any>('config/kindred.json', {
        name: 'Kindred',
        enabled: true,
        secret: '',
        fieldMapping: {}
      });
      const updated = { ...current, ...body.kindred };
      saveJSONFile('config/kindred.json', updated);
    }

    // 3b. Update gather.json if provided
    if (body.gather) {
      const current = loadJSONFile<any>('config/gather.json', {
        name: 'Gather',
        enabled: true,
        secret: 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK',
        fieldMapping: {
          caseId: 'id',
          firstName: 'deceased.firstName',
          lastName: 'deceased.lastName',
          email: 'deceased.email',
          phone: 'deceased.phone',
          funeralHome: 'location.name',
          director: 'service.director',
          serviceDate: 'service.date',
          caseStatus: 'status',
          address: 'location.address',
          city: 'location.city',
          state: 'location.state',
          zip: 'location.zip'
        },
        triggerType: 'At Need',
        pipeline_id: null,
        stage_id: null,
        owner_id: null,
        duplicateStrategy: ['email']
      });
      const updated = { ...current, ...body.gather };
      saveJSONFile('config/gather.json', updated);
    }

    // 3c. Update passare.json if provided
    if (body.passare) {
      const current = loadJSONFile<any>('config/passare.json', {
        name: 'Passare',
        enabled: false,
        secret: '',
        fieldMapping: {}
      });
      const updated = { ...current, ...body.passare };
      saveJSONFile('config/passare.json', updated);
    }

    // 3d. Update srs.json if provided
    if (body.srs) {
      const current = loadJSONFile<any>('config/srs.json', {
        name: 'SRS',
        enabled: false,
        secret: '',
        fieldMapping: {}
      });
      const updated = { ...current, ...body.srs };
      saveJSONFile('config/srs.json', updated);
    }

    // 4. Update parent .env file if provided
    if (body.env) {
      const currentEnv = loadEnvVars();
      const newEnv = { ...currentEnv, ...body.env };

      const envPath = getParentPath('.env');
      let content = '';

      if (fs.existsSync(envPath)) {
        content = fs.readFileSync(envPath, 'utf8');
      }

      const lines = content.split(/\r?\n/);
      const updatedLines = [...lines];

      // Update keys in place or append them
      for (const [key, value] of Object.entries(body.env)) {
        let keyFound = false;
        for (let i = 0; i < updatedLines.length; i++) {
          const line = updatedLines[i].trim();
          if (line.startsWith(`${key}=`)) {
            updatedLines[i] = `${key}=${value}`;
            keyFound = true;
            break;
          }
        }
        if (!keyFound) {
          updatedLines.push(`${key}=${value}`);
        }
      }

      const lineEnding = content.includes('\r\n') ? '\r\n' : '\n';
      fs.writeFileSync(envPath, updatedLines.join(lineEnding), 'utf8');
    }

    return NextResponse.json({ success: true, message: 'Configuration saved and hot-reloaded successfully' });
  } catch (error: any) {
    console.error('Failed to save configurations:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
