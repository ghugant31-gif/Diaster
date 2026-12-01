# DisasterX

DisasterX is a disaster assessment and emergency response web app built for responders working with satellite imagery, drone photos, and aerial video. Teams can upload footage, detect people, vehicles, and damaged structures, map coordinates within a 10-meter accuracy target, review AI-assisted priority zones, and export reports for field crews.

## How the App Is Organized

### Interface & Workflows (`src/`)

- **Layout & Navigation**: `index.html`, `src/index.css`, `src/components/NavigationShell.tsx`, and `src/App.tsx` (lazy-loaded views with `React.lazy` and `Suspense`).
- **Command Dashboard**: `src/components/DashboardPage.tsx` summarizes affected area, people detected, damaged buildings, vehicles, staged supplies, active alerts, and recent surveys. Curated sample scenarios live in `src/data/demoDataset.ts` and are always marked `DEMO DATA`.
- **Media Upload & Validation**: `src/components/UploadAnalysePage.tsx` handles satellite images, drone photos, and drone video, validating file formats and sizes via `src/utils/exportFormats.ts` and reading embedded GPS tags with `src/utils/exifParser.ts`.
- **Object Detection & Video Review**: `src/components/DetectionAndVideoPage.tsx` displays bounding boxes, confidence scores, category filters, and annotated video playback backed by `/api/analyze`.
- **Damage Grading**: `src/components/DamageAssessmentPage.tsx` and `src/utils/workflowEngine.ts` group structures into four tiers (`No Visible Damage`, `Minor Damage`, `Moderate Damage`, and `Severe Damage`).
- **Georeferencing**: `src/components/GeoreferencingPage.tsx` and `src/utils/georeferencing.ts` project pixel detections onto WGS84 coordinates and evaluate mean positional error against the `<= 10m` target.
- **Interactive Map**: `src/components/TacticalMapView.tsx` (with `src/hooks/useDebounce.ts`) plots impact areas, people, damaged buildings, blocked roads, hospitals, shelters, relief centers, and emergency units on Leaflet with layer filters and search.
- **Multi-Agent Workflow & Response Plans**: `src/components/AgentsPage.tsx` visualizes the 6-step analysis pipeline, while `src/components/ResponsePlanningPage.tsx` gives human commanders explicit approve, hold, or field-verify controls before any dispatch.
- **Reports, Accounts & Settings**: `src/components/ReportsPage.tsx` exports PDF, CSV, and GeoJSON files; `src/components/AuthPage.tsx` handles responder sign-in; `src/components/SettingsPage.tsx` lets operators tune confidence thresholds and accuracy targets.

### Backend & Security (`server/` and `server.ts`)

- **App Entry & Server**: `server.ts` starts the Express server on port `3000` (with Vite middleware in development and static serving in production), built around `server/app.ts` and `server/routes/apiRoutes.ts`.
- **Security Middleware**: `server/middleware/security.ts` sets HTTP security headers via `helmet`, enforces strict `cors` origin checks, and applies `express-rate-limit` rules to `/api`, `/api/auth`, and `/api/analyze`.
- **Validation & Controllers**: `server/validation/schemas.ts` validates and cleans request bodies and query parameters with `zod`. `server/controllers/authController.ts` manages responder accounts using `scrypt` password hashing and signed Bearer tokens, and `server/controllers/incidentController.ts` handles incident records and server-side Gemini Vision requests.

## Running Locally

```bash
# Install packages
npm install

# Start the development server on http://localhost:3000
npm run dev

# Run frontend and backend tests (Jest, Supertest, React Testing Library)
npm test

# Run TypeScript and ESLint checks
npm run lint

# Check formatting with Prettier
npm run format:check

# Build for production
npm run build
```

## Optional Setup

- **Live Vision Analysis**: Add `GEMINI_API_KEY` to your environment secrets to turn on live multimodal detection through `/api/analyze`. Without a key, the endpoint explicitly returns `503 GEMINI_NOT_CONFIGURED`, and operators can switch to the clearly labeled **Demo Simulation Mode** in the upload panel.
- **Firebase Sync**: Responder accounts work out of the box using local encrypted sessions. If you want cloud-persisted auth and Firestore storage, add a `firebase-applet-config.json` configuration.
