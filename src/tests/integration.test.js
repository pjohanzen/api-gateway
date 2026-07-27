const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const axios = require('axios');

// Configure test environment variables before requiring env/app
process.env.PORT = '0'; // ephemeral port
process.env.PIPEDRIVE_API_TOKEN = 'test-token';
process.env.PIPEDRIVE_DOMAIN = 'test-domain';
process.env.WEBHOOK_SECRET = 'test-secret';
process.env.MOCK_PIPEDRIVE = 'false';

// Intercept axios get/post calls
const originalGet = axios.get;
const originalPost = axios.post;

let getMock = null;
let postMock = null;

axios.get = async function (url, config) {
  if (getMock) {
    return getMock(url, config);
  }
  return originalGet.apply(this, arguments);
};

axios.post = async function (url, data, config) {
  if (postMock) {
    return postMock(url, data, config);
  }
  return originalPost.apply(this, arguments);
};

// Import app
const app = require('../app');

test.describe('FCA Integration API Tests', () => {
  let server;
  let baseUrl;

  test.before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://localhost:${port}`;
  });

  test.after(() => {
    // Restore axios and close server
    axios.get = originalGet;
    axios.post = originalPost;
    server.close();
  });

  test.afterEach(() => {
    getMock = null;
    postMock = null;
  });

  test('GET /health - should return status OK', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');
    assert.ok(body.timestamp);
  });

  test('POST /api/new-case - missing auth header should return 401', async () => {
    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.strictEqual(res.status, 401);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.match(body.message, /missing Authorization/i);
  });

  test('POST /api/new-case - malformed auth header should return 401', async () => {
    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'BadToken test-secret',
      },
      body: JSON.stringify({}),
    });
    assert.strictEqual(res.status, 401);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.match(body.message, /expected "Bearer/i);
  });

  test('POST /api/new-case - invalid secret should return 401', async () => {
    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer wrong-secret',
      },
      body: JSON.stringify({}),
    });
    assert.strictEqual(res.status, 401);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.match(body.message, /invalid token/i);
  });

  test('POST /api/new-case - missing required fields should return 400', async () => {
    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-secret',
      },
      body: JSON.stringify({
        caseId: 'CASE-1',
        firstName: 'John',
        // missing lastName, email, phone
      }),
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.match(body.message, /Missing required fields: lastName, email, phone/i);
  });

  test('POST /api/new-case - should create Person and Deal if Person does not exist', async () => {
    // 1. Mock Pipedrive Person and Organization search
    getMock = async (url, config) => {
      if (url.endsWith('/persons/search')) {
        return { data: { success: true, data: { items: [] } } };
      }
      if (url.endsWith('/organizations/search')) {
        return { data: { success: true, data: { items: [] } } };
      }
      throw new Error(`Unexpected GET request to ${url}`);
    };

    // 2. Mock Pipedrive Organization, Person and Deal creation
    postMock = async (url, data, config) => {
      if (url.endsWith('/organizations')) {
        assert.strictEqual(data.name, 'Grace Gardens');
        return { data: { success: true, data: { id: 777 } } };
      }
      if (url.endsWith('/persons')) {
        assert.strictEqual(data.name, 'John Doe');
        assert.strictEqual(data.org_id, 777);
        return { data: { success: true, data: { id: 12345 } } };
      }
      if (url.endsWith('/deals')) {
        assert.strictEqual(data.person_id, 12345);
        assert.strictEqual(data.title, 'John Doe — CASE-12345');
        return { data: { success: true, data: { id: 67890 } } };
      }
      throw new Error(`Unexpected POST request to ${url}`);
    };

    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-secret',
      },
      body: JSON.stringify({
        caseId: 'CASE-12345',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '123-456-7890',
        funeralHome: 'Grace Gardens',
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.personId, 12345);
    assert.strictEqual(body.dealId, 67890);
    assert.strictEqual(body.message, 'Person and Deal created successfully');
  });

  test('POST /api/new-case - should reuse Person and only create Deal if Person already exists', async () => {
    // 1. Mock Pipedrive Person search (return an existing Person)
    getMock = async (url, config) => {
      if (url.endsWith('/persons/search')) {
        return {
          data: {
            success: true,
            data: {
              items: [{ item: { id: 9876, name: 'John Doe', email: 'john.doe@example.com' } }]
            }
          }
        };
      }
      throw new Error(`Unexpected GET request to ${url}`);
    };

    // 2. Mock Pipedrive Deal creation
    postMock = async (url, data, config) => {
      if (url.endsWith('/deals')) {
        assert.strictEqual(data.person_id, 9876);
        return { data: { success: true, data: { id: 11223 } } };
      }
      throw new Error(`Unexpected POST request to ${url}`);
    };

    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-secret',
      },
      body: JSON.stringify({
        caseId: 'CASE-12345',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '123-456-7890',
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.personId, 9876);
    assert.strictEqual(body.dealId, 11223);
    assert.strictEqual(body.message, 'Deal created successfully (existing Person found)');
  });

  test('POST /api/new-case - should handle Pipedrive API errors gracefully', async () => {
    // Mock Pipedrive Person search failing
    getMock = async (url, config) => {
      const err = new Error('Pipedrive is down');
      err.response = {
        status: 502,
        data: { error: 'Bad Gateway' }
      };
      throw err;
    };

    const res = await fetch(`${baseUrl}/api/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-secret',
      },
      body: JSON.stringify({
        caseId: 'CASE-12345',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '123-456-7890',
      }),
    });

    assert.strictEqual(res.status, 502);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error, 'Bad Gateway');
  });

  test('POST /api/v1/new-case - versioned endpoint should behave exactly like legacy endpoint', async () => {
    getMock = async (url, config) => {
      if (url.endsWith('/persons/search')) {
        return { data: { success: true, data: { items: [] } } };
      }
      throw new Error(`Unexpected GET request to ${url}`);
    };

    postMock = async (url, data, config) => {
      if (url.endsWith('/persons')) {
        assert.strictEqual(data.name, 'John Doe');
        return { data: { success: true, data: { id: 12345 } } };
      }
      if (url.endsWith('/deals')) {
        return { data: { success: true, data: { id: 67890 } } };
      }
      throw new Error(`Unexpected POST request to ${url}`);
    };

    const res = await fetch(`${baseUrl}/api/v1/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-secret',
      },
      body: JSON.stringify({
        caseId: 'CASE-V1-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '123-456-7890',
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.personId, 12345);
  });

  test('POST /api/kindred/new-case - kindred-specific endpoint should map kindred payload and process', async () => {
    getMock = async (url, config) => {
      if (url.endsWith('/persons/search')) {
        return { data: { success: true, data: { items: [] } } };
      }
      throw new Error(`Unexpected GET request to ${url}`);
    };

    postMock = async (url, data, config) => {
      if (url.endsWith('/persons')) {
        assert.strictEqual(data.name, 'Kindred Person');
        return { data: { success: true, data: { id: 22222 } } };
      }
      if (url.endsWith('/deals')) {
        return { data: { success: true, data: { id: 33333 } } };
      }
      throw new Error(`Unexpected POST request to ${url}`);
    };

    const kindredConfig = require('../../config/kindred.json');
    const kindredSecret = kindredConfig.secret || 'test-secret';

    const res = await fetch(`${baseUrl}/api/kindred/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${kindredSecret}`,
      },
      body: JSON.stringify({
        caseId: 'KIND-100',
        firstName: 'Kindred',
        lastName: 'Person',
        email: 'kindred@example.com',
        phone: '999-999-9999',
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.personId, 22222);
    assert.strictEqual(body.crm, 'Kindred CRM');
  });

  test('POST /api/gather/new-case - should map Gather nested payload and create Person and Deal', async () => {
    getMock = async (url, config) => {
      if (url.endsWith('/persons/search')) {
        return { data: { success: true, data: { items: [] } } };
      }
      if (url.endsWith('/organizations/search')) {
        return { data: { success: true, data: { items: [] } } };
      }
      throw new Error(`Unexpected GET request to ${url}`);
    };

    postMock = async (url, data, config) => {
      if (url.endsWith('/organizations')) {
        return { data: { success: true, data: { id: 777 } } };
      }
      if (url.endsWith('/persons')) {
        assert.strictEqual(data.name, 'George Davis');
        return { data: { success: true, data: { id: 88888 } } };
      }
      if (url.endsWith('/deals')) {
        return { data: { success: true, data: { id: 99999 } } };
      }
      throw new Error(`Unexpected POST request to ${url}`);
    };

    const gatherConfig = require('../../config/gather.json');
    const gatherSecret = gatherConfig.secret || 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK';

    const res = await fetch(`${baseUrl}/api/gather/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${gatherSecret}`,
      },
      body: JSON.stringify({
        id: 'GATH-99218',
        deceased: {
          firstName: 'George',
          lastName: 'Davis',
          email: 'george.davis@example.com',
          phone: '512-555-0199'
        },
        location: {
          name: 'Gather Funeral Home'
        },
        service: {
          date: '2026-07-20',
          director: 'Sarah Connor'
        },
        status: 'Arranging',
        triggerType: 'At Need'
      }),
    });

    assert.strictEqual(res.status, 201);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.personId, 88888);
    assert.strictEqual(body.dealId, 99999);
    assert.strictEqual(body.crm, 'Gather CRM');
  });

  test('POST /api/gather/new-case - should skip webhook if triggerType does not match config', async () => {
    const gatherConfig = require('../../config/gather.json');
    const gatherSecret = gatherConfig.secret || 'whsec_gather_7718FEqiz2JzVdBP4r90XRCK';

    const res = await fetch(`${baseUrl}/api/gather/new-case`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${gatherSecret}`,
      },
      body: JSON.stringify({
        id: 'GATH-99218',
        deceased: {
          firstName: 'George',
          lastName: 'Davis',
          email: 'george.davis@example.com',
          phone: '512-555-0199'
        },
        location: {
          name: 'Gather Funeral Home'
        },
        service: {
          date: '2026-07-20',
          director: 'Sarah Connor'
        },
        status: 'Arranging',
        triggerType: 'Arrangement Conference'
      }),
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.skipped, true);
    assert.match(body.message, /ignored due to trigger type/i);
  });
});
