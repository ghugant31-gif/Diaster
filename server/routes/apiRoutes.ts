import { Router } from 'express';
import {
  demoOperatorLogin,
  getCurrentOperator,
  loginOperator,
  logoutOperator,
  registerOperator,
} from '../controllers/authController';
import {
  analyzeMedia,
  getHealthStatus,
  listIncidents,
  saveIncident,
  updateRecommendationStatus,
} from '../controllers/incidentController';
import { analyzeRateLimiter, authRateLimiter } from '../middleware/security';
import {
  analyzeRequestSchema,
  createIncidentSchema,
  incidentsQuerySchema,
  loginSchema,
  registerSchema,
  updateRecommendationSchema,
  validateBody,
  validateQuery,
} from '../validation/schemas';

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', getHealthStatus);

  // Auth routes with dedicated rate limiter & Zod validation
  router.post(
    '/auth/register',
    authRateLimiter,
    validateBody(registerSchema),
    registerOperator
  );
  router.post('/auth/login', authRateLimiter, validateBody(loginSchema), loginOperator);
  router.post('/auth/demo', authRateLimiter, demoOperatorLogin);
  router.get('/auth/me', getCurrentOperator);
  router.post('/auth/logout', logoutOperator);

  // Incident & assessment workflow routes
  router.get('/incidents', validateQuery(incidentsQuerySchema), listIncidents);
  router.post('/incidents', validateBody(createIncidentSchema), saveIncident);
  router.patch(
    '/incidents/:id/recommendations/:recId',
    validateBody(updateRecommendationSchema),
    updateRecommendationStatus
  );

  // Server-side Gemini Vision multimodal analysis route
  router.post(
    '/analyze',
    analyzeRateLimiter,
    validateBody(analyzeRequestSchema),
    analyzeMedia
  );

  return router;
}
