import React from 'react';
import { jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import request from 'supertest';
import { createApp } from '../server/app';
import { clearAuthStateForTests } from '../server/controllers/authController';
import { clearIncidentsForTests } from '../server/controllers/incidentController';
import { createInitialDemoIncidents } from '../src/data/demoDataset';

// Mock Leaflet-backed TacticalMapView so fast component tests run cleanly in JSDOM
jest.unstable_mockModule('../src/components/TacticalMapView', () => ({
  TacticalMapView: ({ dataOriginLabel }: { dataOriginLabel: string }) =>
    React.createElement(
      'div',
      { 'data-testid': 'fast-mock-map' },
      `Map Preview (${dataOriginLabel})`
    ),
}));

const { DashboardPage } = await import('../src/components/DashboardPage');
const { default: App } = await import('../src/App');

const app = createApp();
const demoIncidents = createInitialDemoIncidents();

describe('DisasterX Fast Verification Suite (API + Core Components)', () => {
  beforeEach(() => {
    clearAuthStateForTests();
    clearIncidentsForTests();
  });

  test('GET /api/health and GET /api/incidents return valid responses with security headers', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.headers['ratelimit-limit']).toBeDefined();

    const incidentsRes = await request(app).get('/api/incidents');
    expect(incidentsRes.status).toBe(200);
    expect(Array.isArray(incidentsRes.body.incidents)).toBe(true);
  });

  test('POST /api/auth/demo issues an operator token and rejects invalid /api/analyze payloads', async () => {
    const demoAuth = await request(app).post('/api/auth/demo');
    expect(demoAuth.status).toBe(200);
    expect(demoAuth.body.token).toBeTruthy();

    const invalidAnalyze = await request(app).post('/api/analyze').send({
      disasterType: 'InvalidHazard',
      imageBase64: 'bad',
    });
    expect(invalidAnalyze.status).toBe(400);
    expect(invalidAnalyze.body.error).toBe('VALIDATION_ERROR');
  });

  test('DashboardPage renders key metrics and triggers navigation callbacks', () => {
    const onNavigate = jest.fn();
    const onSelectIncident = jest.fn();

    render(
      React.createElement(DashboardPage, {
        incidents: demoIncidents,
        activeIncident: demoIncidents[0],
        onSelectIncident,
        onNavigate,
      })
    );

    expect(
      screen.getByText('Integrated Satellite & Drone Emergency Assessment')
    ).toBeInTheDocument();
    expect(screen.getByText('Affected Areas')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Review Response Plans' }));
    expect(onNavigate).toHaveBeenCalledWith('response');
  });

  test('App renders accessible <main> landmark and primary navigation shell', async () => {
    const originalFetch = globalThis.fetch;
    const mockFetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: async () => ({ status: 'ok', incidents: [] }),
      } as Response)
    );
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    try {
      render(React.createElement(App));

      const mainRegion = screen.getByRole('main', {
        name: 'DisasterX Primary Workspace',
      });
      expect(mainRegion).toBeInTheDocument();
      expect(screen.getByLabelText('Primary Navigation')).toBeInTheDocument();

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(2);
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
