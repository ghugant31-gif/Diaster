import { GoogleGenAI, Type } from '@google/genai';
import type { Request, Response } from 'express';
import { getEnvConfig } from '../config/env';
import { logServerEvent } from '../middleware/requestLogger';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { getAuthUserFromRequest } from './authController';

export interface StoredIncidentRecord {
  id: string;
  title: string;
  sector: string;
  disasterType: 'Flood' | 'Earthquake' | 'Cyclone' | 'Landslide' | 'Urban Fire';
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  dataOrigin: 'DEMO DATA' | 'LIVE GEMINI AI' | 'USER UPLOAD';
  recommendations?: Array<{
    id: string;
    approvalStatus: string;
    approvedBy?: string;
    approvedAt?: string;
  }>;
  [key: string]: unknown;
}

// Indexed Map for O(1) lookup by incident ID + ordered list cache
const incidentsMap = new Map<string, StoredIncidentRecord>();

export function clearIncidentsForTests(): void {
  incidentsMap.clear();
}

export function isGeminiConfigured(): boolean {
  return Boolean(getEnvConfig().geminiApiKey);
}

export function isFirebaseConfigured(): boolean {
  return getEnvConfig().firebaseConfigured;
}

export function getHealthStatus(_req: Request, res: Response): void {
  const env = getEnvConfig();
  sendSuccess(res, {
    status: 'ok',
    environment: env.nodeEnv,
    geminiConfigured: Boolean(env.geminiApiKey),
    firebaseConfigured: env.firebaseConfigured,
    edgeGpuEndpointConfigured: Boolean(env.edgeGpuEndpoint),
    edgeArchitecture: 'Modular ONNX / TensorRT Edge-Ready Pipeline',
  });
}

export function listIncidents(_req: Request, res: Response): void {
  const query = (res.locals.validatedQuery ?? {}) as {
    disasterType?: string;
    severity?: string;
    search?: string;
    limit?: number;
  };

  let results = Array.from(incidentsMap.values()).reverse();

  if (query.disasterType) {
    results = results.filter((i) => i.disasterType === query.disasterType);
  }
  if (query.severity) {
    results = results.filter((i) => i.severity === query.severity);
  }
  if (query.search) {
    const q = query.search.toLowerCase();
    results = results.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.sector.toLowerCase().includes(q) ||
        i.id.toLowerCase().includes(q)
    );
  }

  const limit = query.limit ?? 50;
  sendSuccess(res, {
    incidents: results.slice(0, limit),
    total: results.length,
  });
}

export function saveIncident(req: Request, res: Response): void {
  const { incident } = req.body as { incident: StoredIncidentRecord };
  incidentsMap.set(incident.id, incident);
  logServerEvent('info', 'incident_persisted', {
    requestId: res.locals.requestId ?? null,
    incidentId: incident.id,
    disasterType: incident.disasterType,
    dataOrigin: incident.dataOrigin,
  });
  sendSuccess(res, { ok: true, id: incident.id }, 201);
}

export function updateRecommendationStatus(req: Request, res: Response): void {
  const { id, recId } = req.params;
  const { status } = req.body as { status: string };

  const incident = incidentsMap.get(id);
  if (!incident) {
    sendError(res, 404, 'INCIDENT_NOT_FOUND', `Incident "${id}" was not found.`);
    return;
  }

  const recs = incident.recommendations ?? [];
  const target = recs.find((r) => r.id === recId);
  if (!target) {
    sendError(
      res,
      404,
      'RECOMMENDATION_NOT_FOUND',
      `Recommendation "${recId}" was not found on incident "${id}".`
    );
    return;
  }

  const user = getAuthUserFromRequest(req);
  target.approvalStatus = status;
  target.approvedBy = user
    ? `${user.name} (${user.role})`
    : 'Authorized Duty Officer (Session)';
  target.approvedAt = new Date().toISOString();

  logServerEvent('info', 'recommendation_updated', {
    requestId: res.locals.requestId ?? null,
    incidentId: id,
    recommendationId: recId,
    status,
  });

  sendSuccess(res, { ok: true, recommendation: target });
}

export async function analyzeMedia(req: Request, res: Response): Promise<void> {
  const { imageBase64, mimeType, disasterType, mediaType, sector } = req.body as {
    imageBase64: string;
    mimeType: string;
    disasterType: string;
    mediaType: string;
    sector: string;
  };

  const { geminiApiKey } = getEnvConfig();
  if (!geminiApiKey) {
    sendError(
      res,
      503,
      'GEMINI_NOT_CONFIGURED',
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets for live Gemini AI analysis, or select Demo Simulation Mode.'
    );
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `You are the DisasterX Multi-Agent Assessment Engine analyzing an uploaded ${mediaType} frame for a ${disasterType} emergency in sector "${sector}".
Inspect ONLY what is actually visible in this image.
Identify visible objects across these exact categories:
- "People"
- "Vehicles"
- "Buildings"
- "Roads"
- "Flood-Affected Region"
- "Damaged Infrastructure"

For each detected object, provide:
- category (one of the 6 exact strings above)
- label (concise descriptive label)
- confidence (0.50 to 0.99)
- damageLevel ("No Visible Damage" | "Minor Damage" | "Moderate Damage" | "Severe Damage")
- bbox: normalized coordinates { x, y, width, height } in 0..1 relative to image top-left
- notes: short engineering or rescue observation

Also provide:
- executiveSummary (2-3 factual sentences describing only what is visible)
- estimatedAffectedAreaSqKm (realistic numeric estimate >= 0.1)`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: { type: Type.STRING },
            estimatedAffectedAreaSqKm: { type: Type.NUMBER },
            detections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  label: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  damageLevel: { type: Type.STRING },
                  notes: { type: Type.STRING },
                  bbox: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                      width: { type: Type.NUMBER },
                      height: { type: Type.NUMBER },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    logServerEvent('info', 'gemini_analysis_completed', {
      requestId: res.locals.requestId ?? null,
      disasterType,
      mediaType,
      sector,
    });
    sendSuccess(res, {
      source: 'LIVE GEMINI AI',
      model: 'gemini-4-hydrogen',
      result: parsed,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unexpected error calling Gemini API.';
    logServerEvent('error', 'gemini_upstream_error', {
      requestId: res.locals.requestId ?? null,
      error: message,
    });
    sendError(res, 502, 'GEMINI_UPSTREAM_ERROR', message);
  }
}
