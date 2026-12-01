import { jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createInitialDemoIncidents } from '../src/data/demoDataset';
import { AuthPage } from '../src/components/AuthPage';
import { DamageAssessmentPage } from '../src/components/DamageAssessmentPage';
import { EmergencyBroadcastBanner } from '../src/components/EmergencyBroadcastBanner';
import { SectionErrorBoundary } from '../src/components/ErrorBoundary';
import { GeoreferencingPage } from '../src/components/GeoreferencingPage';
import { MonitoringPage } from '../src/components/MonitoringPage';
import { ResponsePlanningPage } from '../src/components/ResponsePlanningPage';
import { SettingsPage } from '../src/components/SettingsPage';
import { UploadAnalysePage } from '../src/components/UploadAnalysePage';

// Mock TacticalMapView before importing DashboardPage in ESM Jest
jest.unstable_mockModule('../src/components/TacticalMapView', () => ({
  TacticalMapView: ({ dataOriginLabel }: { dataOriginLabel: string }) => (
    <div data-testid="mock-tactical-map">Map Preview ({dataOriginLabel})</div>
  ),
}));

const { DashboardPage } = await import('../src/components/DashboardPage');

const demoIncidents = createInitialDemoIncidents();
const primaryIncident = demoIncidents[0];

describe('DisasterX React Component & Accessibility Tests', () => {
  test('DashboardPage renders KPI cards, active alerts, and handles navigation actions', () => {
    const onNavigate = jest.fn();
    const onSelectIncident = jest.fn();

    render(
      <DashboardPage
        incidents={demoIncidents}
        activeIncident={primaryIncident}
        onSelectIncident={onSelectIncident}
        onNavigate={onNavigate}
      />
    );

    expect(
      screen.getByText('Integrated Satellite & Drone Emergency Assessment')
    ).toBeInTheDocument();
    expect(screen.getByText('Affected Areas')).toBeInTheDocument();
    expect(screen.getByText('Detected People')).toBeInTheDocument();
    expect(screen.getByText('Damaged Buildings')).toBeInTheDocument();
    expect(screen.getByText('Disaster Severity & Damage Levels')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Inspect 6-Agent Workflow' }));
    expect(onNavigate).toHaveBeenCalledWith('agents');
  });

  test('UploadAnalysePage allows switching media channels and running Demo Simulation Mode', async () => {
    const onComplete = jest.fn<(assessment: { dataOrigin: string }) => void>();

    render(
      <UploadAnalysePage
        systemHealth={{
          status: 'ok',
          geminiConfigured: false,
          firebaseConfigured: false,
          edgeGpuEndpointConfigured: false,
          edgeArchitecture: 'Modular',
        }}
        settings={{
          confidenceThreshold: 0.5,
          targetPositionalErrorM: 10,
          edgeGpuEnabled: true,
          edgeNodeTarget: 'Cloud Gemini 4 Hydrogen',
          autoRunAgentsOnUpload: true,
          showDemoBanner: true,
        }}
        onAssessmentComplete={onComplete}
      />
    );

    expect(screen.getByLabelText('Disaster Type')).toBeInTheDocument();
    expect(screen.getByLabelText('Sector / Incident Name')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Run Demo Simulation Mode/i }));

    await waitFor(
      () => {
        expect(onComplete).toHaveBeenCalledTimes(1);
      },
      { timeout: 2000 }
    );
    expect(onComplete.mock.calls[0][0].dataOrigin).toBe('DEMO DATA');
  });

  test('ResponsePlanningPage displays explainable plans and triggers personnel approval handler', () => {
    const onUpdateStatus = jest.fn();
    const onNavigate = jest.fn();

    render(
      <ResponsePlanningPage
        assessment={primaryIncident}
        authUser={null}
        onUpdateRecommendationStatus={onUpdateStatus}
        onNavigate={onNavigate}
      />
    );

    expect(
      screen.getByText(/Decision Support Only — Authorized Personnel Approval Required/i)
    ).toBeInTheDocument();

    const approveButtons = screen.getAllByRole('button', {
      name: 'Approve for Dispatch',
    });
    fireEvent.click(approveButtons[0]);
    expect(onUpdateStatus).toHaveBeenCalledWith(
      primaryIncident.id,
      primaryIncident.recommendations[0].id,
      'Approved for Dispatch'
    );
  });

  test('DamageAssessmentPage and GeoreferencingPage render 4 damage tiers and <= 10m evaluation', () => {
    const { rerender } = render(<DamageAssessmentPage assessment={primaryIncident} />);
    expect(screen.getAllByText('No Visible Damage').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Minor Damage').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Moderate Damage').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Severe Damage').length).toBeGreaterThanOrEqual(1);

    rerender(<GeoreferencingPage assessment={primaryIncident} />);
    expect(screen.getByText(/Positional Accuracy Evaluation Panel/i)).toBeInTheDocument();
    expect(screen.getByText('PASS')).toBeInTheDocument();
  });

  test('DetectionAndVideoPage and AgentsPage render interactive detections and 6-agent pipeline', async () => {
    const { DetectionAndVideoPage } =
      await import('../src/components/DetectionAndVideoPage');
    const { AgentsPage } = await import('../src/components/AgentsPage');

    const { rerender } = render(
      <DetectionAndVideoPage
        assessment={primaryIncident}
        settings={{
          confidenceThreshold: 0.5,
          targetPositionalErrorM: 10,
          edgeGpuEnabled: true,
          edgeNodeTarget: 'Cloud Gemini 4 Hydrogen',
          autoRunAgentsOnUpload: true,
          showDemoBanner: true,
        }}
      />
    );
    expect(screen.getByTestId('detection-viewport')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Annotated Video Analysis/i }));
    expect(screen.getByRole('button', { name: 'Play video' })).toBeInTheDocument();

    const onNavigate = jest.fn();
    rerender(<AgentsPage assessment={primaryIncident} onNavigate={onNavigate} />);
    expect(
      screen.getByText('Integrated 6-Agent Multi-Agent Assessment Architecture')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /View Decision Outputs/i }));
    expect(onNavigate).toHaveBeenCalledWith('response');
  });

  test('AuthPage and SettingsPage expose properly labeled accessible form controls', () => {
    const onAuthSuccess = jest.fn();
    const onLogout = jest.fn();

    const { rerender } = render(
      <AuthPage
        authUser={null}
        onAuthSuccess={onAuthSuccess}
        onLogout={onLogout}
        firebaseConfigured={false}
      />
    );

    expect(screen.getByLabelText('Official Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Register Operator' }));
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Command Role')).toBeInTheDocument();

    const onUpdateSettings = jest.fn();
    const onReset = jest.fn();
    rerender(
      <SettingsPage
        settings={{
          confidenceThreshold: 0.5,
          targetPositionalErrorM: 10,
          edgeGpuEnabled: true,
          edgeNodeTarget: 'Cloud Gemini 4 Hydrogen',
          autoRunAgentsOnUpload: true,
          showDemoBanner: true,
        }}
        onUpdateSettings={onUpdateSettings}
        systemHealth={{
          status: 'ok',
          geminiConfigured: false,
          firebaseConfigured: false,
          edgeGpuEndpointConfigured: false,
          edgeArchitecture: 'Modular',
        }}
        onResetDemoData={onReset}
      />
    );

    expect(screen.getByLabelText(/Detection Confidence Threshold/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Georeferencing Mean Error Target/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Edge GPU Pre-Tiling Pipeline')).toBeInTheDocument();
  });

  test('SectionErrorBoundary isolates crashes and recovers on retry', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    const FaultyWidget = () => {
      if (shouldThrow) {
        throw new Error('Simulated telemetry crash');
      }
      return <div>Telemetry recovered cleanly</div>;
    };

    try {
      render(
        <SectionErrorBoundary sectionName="Telemetry Panel">
          <FaultyWidget />
        </SectionErrorBoundary>
      );

      expect(
        screen.getByText('Telemetry Panel encountered a runtime error')
      ).toBeInTheDocument();
      expect(screen.getByText('Simulated telemetry crash')).toBeInTheDocument();

      shouldThrow = false;
      fireEvent.click(screen.getByRole('button', { name: 'Retry Telemetry Panel' }));
      expect(screen.getByText('Telemetry recovered cleanly')).toBeInTheDocument();
    } finally {
      consoleSpy.mockRestore();
    }
  });

  test('EmergencyBroadcastBanner cycles simulated alerts and acknowledges broadcasts', () => {
    const onJumpToIncident = jest.fn();
    const onNavigate = jest.fn();

    render(
      <EmergencyBroadcastBanner
        onJumpToIncident={onJumpToIncident}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText(/DEMO BROADCAST · SIMULATED/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Flash Flood Surge Advisory — Riverfront Highway Corridor/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Next Alert' }));
    expect(
      screen.getByText(/M5\.1 Aftershock Alert — Multi-Story Structural Exclusion Zone/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Acknowledge' }));
    expect(screen.getByText('Acknowledged')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Inspect Sector' }));
    expect(onJumpToIncident).toHaveBeenCalledWith('INC-2026-EQ02');
    expect(onNavigate).toHaveBeenCalledWith('monitoring');
  });

  test('MonitoringPage renders simulated field unit telemetry and handles polling and pause controls', () => {
    const onSelectIncident = jest.fn();
    const onNavigate = jest.fn();

    render(
      <MonitoringPage
        incidents={demoIncidents}
        activeIncidentId={primaryIncident.id}
        onSelectIncident={onSelectIncident}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText('Live Stream Active')).toBeInTheDocument();
    expect(screen.getByText('DEMO DATA · SIMULATED STREAM')).toBeInTheDocument();
    expect(screen.getByText('Packet #001')).toBeInTheDocument();
    expect(screen.getByText('Rescue Boat Alpha-2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Poll Telemetry' }));
    expect(screen.getByText('Packet #002')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pause Stream' }));
    expect(screen.getByText('Stream Paused')).toBeInTheDocument();
  });

  test('UploadAnalysePage displays dismissible error toast when invalid file type is staged', () => {
    const onComplete = jest.fn();

    render(
      <UploadAnalysePage
        systemHealth={{
          status: 'ok',
          geminiConfigured: false,
          firebaseConfigured: false,
          edgeGpuEndpointConfigured: false,
          edgeArchitecture: 'Modular',
        }}
        settings={{
          confidenceThreshold: 0.5,
          targetPositionalErrorM: 10,
          edgeGpuEnabled: true,
          edgeNodeTarget: 'Cloud Gemini 4 Hydrogen',
          autoRunAgentsOnUpload: true,
          showDemoBanner: true,
        }}
        onAssessmentComplete={onComplete}
      />
    );

    const fileInput = screen.getByLabelText(/Upload satellite image file/i);
    const badFile = new File(['not an image'], 'corrupt.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(screen.getByText('Upload Validation Failed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Upload Validation Failed')).not.toBeInTheDocument();
  });
});
