import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirestoreDb } from './config';
import type {
  ActionItem,
  ConsolidatedReport,
  Finding,
  Project,
  ReviewStatus,
  ShieldInspection,
  ZeroAuditRun,
} from '@/types/domain';

const STORAGE_PREFIX = 'ruminexo_state_v1_';

export interface WorkspaceSnapshot {
  projects: Project[];
  zeroRuns: ZeroAuditRun[];
  shieldInspections: ShieldInspection[];
  findings: Finding[];
  actions: ActionItem[];
  reports: ConsolidatedReport[];
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function loadLocalWorkspace(uid: string): WorkspaceSnapshot | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as WorkspaceSnapshot;
  } catch {
    return null;
  }
}

export function saveLocalWorkspace(uid: string, snapshot: WorkspaceSnapshot): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors in restricted browsers
  }
}

export async function loadFirestoreWorkspace(uid: string): Promise<WorkspaceSnapshot | null> {
  const db = getFirestoreDb();
  if (!db) return null;

  try {
    const byOwner = (colName: string) => query(collection(db, colName), where('ownerUid', '==', uid));

    const [projSnap, findSnap, inspSnap, actSnap, repSnap] = await Promise.all([
      getDocs(byOwner('projects')),
      getDocs(byOwner('findings')),
      getDocs(byOwner('inspections')),
      getDocs(byOwner('actions')),
      getDocs(byOwner('reports')),
    ]);

    const projects = projSnap.docs.map((d) => d.data() as Project);
    const findings = findSnap.docs.map((d) => d.data() as Finding);
    const shieldInspections = inspSnap.docs.map((d) => d.data() as ShieldInspection);
    const actions = actSnap.docs.map((d) => d.data() as ActionItem);
    const reports = repSnap.docs.map((d) => d.data() as ConsolidatedReport);

    if (projects.length === 0 && findings.length === 0) {
      return null;
    }

    return {
      projects,
      zeroRuns: [],
      shieldInspections,
      findings,
      actions,
      reports,
    };
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] No se pudo cargar estado remoto:', err);
    return null;
  }
}

export async function persistProject(project: Project): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  try {
    await setDoc(doc(db, 'projects', project.id), stripUndefined(project));
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] Error guardando proyecto:', err);
  }
}

export async function persistFindings(findings: Finding[]): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  try {
    await Promise.all(
      findings.map((finding) => setDoc(doc(db, 'findings', finding.id), stripUndefined(finding))),
    );
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] Error guardando hallazgos:', err);
  }
}

export async function persistFindingReview(
  findingId: string,
  status: ReviewStatus,
  reviewerNote?: string,
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  try {
    await updateDoc(doc(db, 'findings', findingId), {
      status,
      reviewerNote: reviewerNote ?? '',
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] Error actualizando revisión:', err);
  }
}

export async function persistShieldInspection(inspection: ShieldInspection): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  try {
    // Do not store massive base64 payloads inside Firestore documents; keep metadata + small preview only
    const safeInspection: ShieldInspection = {
      ...inspection,
      photoPreviewUrl:
        inspection.photoPreviewUrl.startsWith('data:') && inspection.photoPreviewUrl.length > 120_000
          ? ''
          : inspection.photoPreviewUrl,
    };
    await setDoc(doc(db, 'inspections', inspection.id), stripUndefined(safeInspection));
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] Error guardando inspección SHIELD:', err);
  }
}

export async function persistActionItem(action: ActionItem): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  try {
    await setDoc(doc(db, 'actions', action.id), stripUndefined(action));
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] Error guardando acción:', err);
  }
}

export async function persistReport(report: ConsolidatedReport): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  try {
    await setDoc(doc(db, 'reports', report.id), stripUndefined(report));
  } catch (err) {
    console.warn('[OBRA ZERO Firestore] Error guardando informe:', err);
  }
}
