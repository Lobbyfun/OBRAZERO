import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { initFirebaseAppCheck } from '@/core/firebase/appCheck';
import { ensureDemoAuth } from '@/core/firebase/auth';
import { getGeminiModelName, isFirebaseConfigured } from '@/core/firebase/config';
import {
  loadFirestoreWorkspace,
  loadLocalWorkspace,
  persistActionItem,
  persistFindingReview,
  persistFindings,
  persistProject,
  persistReport,
  persistShieldInspection,
  saveLocalWorkspace,
} from '@/core/firebase/firestore';
import { getActiveAiModelName, isAiLogicAvailable, probeOpenAiProxy } from '@/core/ai/geminiClient';
import { buildInitialDemoAuditState, DEFAULT_DEMO_PROJECT_ID } from '@/core/demo/sampleData';
import type {
  ActionItem,
  AppRuntimeStatus,
  ConsolidatedReport,
  Finding,
  Project,
  ReviewStatus,
  ShieldInspection,
  ZeroAuditRun,
} from '@/types/domain';
import { createId } from '@/utils/format';

interface AppContextValue {
  ready: boolean;
  runtime: AppRuntimeStatus;
  authWarning?: string;
  projects: Project[];
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
  activeProject: Project | undefined;
  zeroRuns: ZeroAuditRun[];
  shieldInspections: ShieldInspection[];
  findings: Finding[];
  actions: ActionItem[];
  reports: ConsolidatedReport[];
  selectedFinding: Finding | null;
  setSelectedFinding: (f: Finding | null) => void;
  rfiModalFinding: Finding | null;
  setRfiModalFinding: (f: Finding | null) => void;
  createProject: (input: {
    code: string;
    name: string;
    location: string;
    type: string;
    description: string;
  }) => Promise<Project>;
  recordZeroAuditRun: (run: ZeroAuditRun, newFindings: Finding[]) => Promise<void>;
  recordShieldInspection: (inspection: ShieldInspection, finding: Finding) => Promise<void>;
  updateFindingStatus: (findingId: string, status: ReviewStatus, reviewerNote?: string) => Promise<void>;
  addActionItem: (action: ActionItem) => Promise<void>;
  addReport: (report: ConsolidatedReport) => Promise<void>;
  resetDemoWorkspace: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authWarning, setAuthWarning] = useState<string | undefined>();
  const [runtime, setRuntime] = useState<AppRuntimeStatus>({
    firebaseConfigured: isFirebaseConfigured(),
    aiLogicAvailable: isAiLogicAvailable(),
    authMode: 'local-demo',
    uid: 'initializing',
    modelName: getGeminiModelName(),
    appCheckActive: false,
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>(DEFAULT_DEMO_PROJECT_ID);
  const [zeroRuns, setZeroRuns] = useState<ZeroAuditRun[]>([]);
  const [shieldInspections, setShieldInspections] = useState<ShieldInspection[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [reports, setReports] = useState<ConsolidatedReport[]>([]);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [rfiModalFinding, setRfiModalFinding] = useState<Finding | null>(null);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const appCheckActive = initFirebaseAppCheck();
      const [session] = await Promise.all([ensureDemoAuth(), probeOpenAiProxy(true)]);
      if (!active) return;

      setAuthWarning(session.warning);
      setRuntime({
        firebaseConfigured: isFirebaseConfigured(),
        aiLogicAvailable: isAiLogicAvailable(),
        authMode: session.mode,
        uid: session.uid,
        modelName: getActiveAiModelName(),
        appCheckActive,
      });

      const local = loadLocalWorkspace(session.uid);
      const remote =
        session.mode === 'firebase-anonymous' ? await loadFirestoreWorkspace(session.uid) : null;
      if (!active) return;

      const source = remote ?? local;
      const isLegacyA01Only =
        source &&
        source.projects.length > 0 &&
        source.projects.every((p) => p.id === 'proj-vivienda-a01');

      if (source && source.projects.length > 0 && !isLegacyA01Only) {
        setProjects(source.projects);
        setActiveProjectId(source.projects[0].id);
        setZeroRuns(source.zeroRuns ?? []);
        setShieldInspections(source.shieldInspections ?? []);
        setFindings(source.findings ?? []);
        setActions(source.actions ?? []);
        setReports(source.reports ?? []);
      } else {
        const seeded = buildInitialDemoAuditState(session.uid);
        setProjects([seeded.project]);
        setActiveProjectId(seeded.project.id);
        setZeroRuns([seeded.zeroRun]);
        setFindings(seeded.findings);
        setShieldInspections([]);
        setActions([]);
        setReports([]);
      }

      setReady(true);
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Persist locally on every state update after hydration
  useEffect(() => {
    if (!ready || !runtime.uid || runtime.uid === 'initializing') return;
    saveLocalWorkspace(runtime.uid, {
      projects,
      zeroRuns,
      shieldInspections,
      findings,
      actions,
      reports,
    });
  }, [ready, runtime.uid, projects, zeroRuns, shieldInspections, findings, actions, reports]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId],
  );

  async function createProject(input: {
    code: string;
    name: string;
    location: string;
    type: string;
    description: string;
  }): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = {
      id: createId('proj'),
      ownerUid: runtime.uid,
      code: input.code.toUpperCase(),
      name: input.name,
      location: input.location,
      type: input.type,
      description: input.description,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
    if (runtime.authMode === 'firebase-anonymous') {
      await persistProject(project);
    }
    return project;
  }

  async function recordZeroAuditRun(run: ZeroAuditRun, newFindings: Finding[]): Promise<void> {
    setZeroRuns((prev) => [run, ...prev]);
    setFindings((prev) => [...newFindings, ...prev]);
    if (runtime.authMode === 'firebase-anonymous') {
      await persistFindings(newFindings);
    }
  }

  async function recordShieldInspection(
    inspection: ShieldInspection,
    finding: Finding,
  ): Promise<void> {
    setShieldInspections((prev) => [inspection, ...prev]);
    setFindings((prev) => [finding, ...prev]);
    if (runtime.authMode === 'firebase-anonymous') {
      await Promise.all([persistShieldInspection(inspection), persistFindings([finding])]);
    }
  }

  async function updateFindingStatus(
    findingId: string,
    status: ReviewStatus,
    reviewerNote?: string,
  ): Promise<void> {
    const now = new Date().toISOString();
    setFindings((prev) =>
      prev.map((f) =>
        f.id === findingId
          ? { ...f, status, reviewerNote: reviewerNote ?? f.reviewerNote, updatedAt: now }
          : f,
      ),
    );
    setSelectedFinding((prev) =>
      prev && prev.id === findingId
        ? { ...prev, status, reviewerNote: reviewerNote ?? prev.reviewerNote, updatedAt: now }
        : prev,
    );
    if (runtime.authMode === 'firebase-anonymous') {
      await persistFindingReview(findingId, status, reviewerNote);
    }
  }

  async function addActionItem(action: ActionItem): Promise<void> {
    setActions((prev) => [action, ...prev]);
    if (runtime.authMode === 'firebase-anonymous') {
      await persistActionItem(action);
    }
  }

  async function addReport(report: ConsolidatedReport): Promise<void> {
    setReports((prev) => [report, ...prev]);
    if (runtime.authMode === 'firebase-anonymous') {
      await persistReport(report);
    }
  }

  function resetDemoWorkspace(): void {
    const seeded = buildInitialDemoAuditState(runtime.uid);
    setProjects([seeded.project]);
    setActiveProjectId(seeded.project.id);
    setZeroRuns([seeded.zeroRun]);
    setFindings(seeded.findings);
    setShieldInspections([]);
    setActions([]);
    setReports([]);
    setSelectedFinding(null);
  }

  const value: AppContextValue = {
    ready,
    runtime,
    authWarning,
    projects,
    activeProjectId: activeProject?.id ?? activeProjectId,
    setActiveProjectId,
    activeProject,
    zeroRuns,
    shieldInspections,
    findings,
    actions,
    reports,
    selectedFinding,
    setSelectedFinding,
    rfiModalFinding,
    setRfiModalFinding,
    createProject,
    recordZeroAuditRun,
    recordShieldInspection,
    updateFindingStatus,
    addActionItem,
    addReport,
    resetDemoWorkspace,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp debe utilizarse dentro de AppProvider');
  }
  return ctx;
}
