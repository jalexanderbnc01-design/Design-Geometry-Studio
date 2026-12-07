import { AiControlMode, PlannedStep } from '../../contracts/aiControlContracts';
import { AppBridgeContext, NATIVE_COMMAND_SPECS } from '../../application-bridge/CommandBridge';
import { listLiveControls } from '../registry/ControlRegistry';
import { requestGeminiPlan } from '../tools/PlaywrightToolRegistry';

export interface PlanGenerationResult {
  steps: PlannedStep[];
  assistantText: string;
  tokens: { promptTokens: number; candidateTokens: number; totalTokens: number };
  playwrightConnected: boolean;
}

export async function generateExecutionPlan(
  instruction: string,
  mode: AiControlMode,
  bridge: AppBridgeContext,
  signal?: AbortSignal
): Promise<PlanGenerationResult> {
  const st = bridge.getState();
  const controlsSummary = listLiveControls(bridge).map(c => ({
    controlId: c.controlId,
    testId: c.testId,
    workspace: c.workspace,
    enabled: c.enabled,
    associatedCommand: c.associatedCommand
  }));

  const appStateSummary = {
    projectName: st.projectName,
    surface: st.surface,
    workspace: st.workspace,
    canvasPx: { width: st.width, height: st.height },
    selectedRegionId: st.selectedRegionId,
    regions: st.regions.map(r => ({
      id: r.id,
      name: r.name,
      vertices: r.outer.length,
      verified: r.verified
    })),
    artworkLayers: st.artworkLayers.map(l => ({ id: l.id, name: l.name, type: l.type, visible: l.visible })),
    viewportLayout: st.viewportLayout
  };

  return requestGeminiPlan(
    {
      instruction,
      mode,
      appState: appStateSummary,
      nativeCommands: NATIVE_COMMAND_SPECS,
      controlsSummary
    },
    signal
  );
}
