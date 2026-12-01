/**
 * @jest-environment node
 */
import request from 'supertest';
import { createApp } from '../server/app';
import { clearAuthStateForTests } from '../server/controllers/authController';
import { clearIncidentsForTests } from '../server/controllers/incidentController';

const app = createApp();

describe('DisasterX Express API Security & Integration Tests', () => {
  beforeEach(() => {
    clearAuthStateForTests();
    clearIncidentsForTests();
  });

  test('GET /api/health returns status, integration flags, Helmet headers, request-id, and rate-limit headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.geminiConfigured).toBe('boolean');
    expect(typeof res.body.firebaseConfigured).toBe('boolean');

    // Request tracing & structured response metadata verification
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.body.meta).toBeDefined();
    expect(res.body.meta.requestId).toBe(res.headers['x-request-id']);
    expect(typeof res.body.meta.timestamp).toBe('string');

    // Helmet & RateLimit headers verification
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['ratelimit-limit']).toBeDefined();
    expect(res.headers['ratelimit-remaining']).toBeDefined();
  });

  test('CORS blocks untrusted third-party origins and permits localhost', async () => {
    const blocked = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted-site.example.com');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error).toBe('CORS_FORBIDDEN');

    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:3000');
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  test('Auth lifecycle: register validation, duplicate check, login, /me, demo, and logout', async () => {
    // Reject invalid input
    const badReg = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(badReg.status).toBe(400);
    expect(badReg.body.error).toBe('VALIDATION_ERROR');

    // Valid registration with sanitization
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Dr. <Mehta>',
      email: 'mehta@agency.gov',
      password: 'Password123',
      role: 'Incident Commander',
      organization: 'Coastal Command',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.name).toBe('Dr. Mehta');
    expect(reg.body.token).toBeTruthy();

    // Duplicate email rejected with 409
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'mehta@agency.gov',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);

    // Wrong password rejected with 401
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'mehta@agency.gov',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds
    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'mehta@agency.gov',
      password: 'Password123',
    });
    expect(goodLogin.status).toBe(200);
    const token = goodLogin.body.token as string;

    // /me requires valid Bearer token
    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    const authMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(authMe.status).toBe(200);
    expect(authMe.body.user.email).toBe('mehta@agency.gov');

    // Logout revokes token
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const revokedMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(revokedMe.status).toBe(401);

    // Demo session login works
    const demoRes = await request(app).post('/api/auth/demo');
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.user.name).toBe('Sarah Jenkins');
  });

  test('Incidents endpoints: Zod validation, filtered query, and recommendation updates', async () => {
    const badCreate = await request(app)
      .post('/api/incidents')
      .send({
        incident: { id: 'X' },
      });
    expect(badCreate.status).toBe(400);

    const validIncident = {
      id: 'INC-TEST-01',
      title: 'Test Flood Zone',
      sector: 'Sector Alpha',
      disasterType: 'Flood',
      severity: 'Critical',
      dataOrigin: 'DEMO DATA',
      recommendations: [
        {
          id: 'rec-1',
          approvalStatus: 'Pending Personnel Approval',
        },
      ],
    };

    const createRes = await request(app)
      .post('/api/incidents')
      .send({ incident: validIncident });
    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBe('INC-TEST-01');

    // Invalid query limit rejected
    const badQuery = await request(app).get('/api/incidents?limit=999');
    expect(badQuery.status).toBe(400);

    // Filtered query matches
    const listRes = await request(app).get(
      '/api/incidents?disasterType=Flood&severity=Critical&search=Alpha'
    );
    expect(listRes.status).toBe(200);
    expect(listRes.body.incidents).toHaveLength(1);

    // Update recommendation status (404 on unknown incident, 200 on valid)
    const missingInc = await request(app)
      .patch('/api/incidents/NON-EXISTENT/recommendations/rec-1')
      .send({ status: 'Approved for Dispatch' });
    expect(missingInc.status).toBe(404);

    const patchRes = await request(app)
      .patch('/api/incidents/INC-TEST-01/recommendations/rec-1')
      .send({ status: 'Approved for Dispatch' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.recommendation.approvalStatus).toBe('Approved for Dispatch');
  });

  test('POST /api/analyze enforces Zod schema and returns 503 when Gemini key is absent', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const badPayload = await request(app).post('/api/analyze').send({
      imageBase64: 'short',
      mimeType: 'application/pdf',
    });
    expect(badPayload.status).toBe(400);

    const unconfigured = await request(app)
      .post('/api/analyze')
      .send({
        imageBase64: 'A'.repeat(64),
        mimeType: 'image/jpeg',
        disasterType: 'Flood',
        mediaType: 'satellite_image',
        sector: 'Sector Alpha',
      });
    expect(unconfigured.status).toBe(503);
    expect(unconfigured.body.error).toBe('GEMINI_NOT_CONFIGURED');

    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
