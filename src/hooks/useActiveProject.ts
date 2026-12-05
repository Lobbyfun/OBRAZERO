import { useMemo } from 'react';
import { useApp } from '@/app/AppProvider';

export function useActiveProjectData() {
  const app = useApp();
  const projectId = app.activeProject?.id;

  return useMemo(() => {
    const projectFindings = app.findings.filter((f) => f.projectId === projectId);
    const zeroFindings = projectFindings.filter((f) => f.module === 'zero');
    const shieldFindings = projectFindings.filter((f) => f.module === 'shield');
    const projectRuns = app.zeroRuns.filter((r) => r.projectId === projectId);
    const projectInspections = app.shieldInspections.filter((i) => i.projectId === projectId);
    const projectActions = app.actions.filter((a) => a.projectId === projectId);
    const projectReports = app.reports.filter((r) => r.projectId === projectId);

    const pendingCount = projectFindings.filter((f) => f.status === 'pendiente').length;
    const discrepancyCount = zeroFindings.filter((f) => f.category !== 'conforme').length;
    const estimatedImpact = zeroFindings.reduce(
      (sum, f) => sum + (f.calculation?.estimatedImpact ?? 0),
      0,
    );

    return {
      project: app.activeProject,
      projectFindings,
      zeroFindings,
      shieldFindings,
      projectRuns,
      projectInspections,
      projectActions,
      projectReports,
      pendingCount,
      discrepancyCount,
      estimatedImpact,
    };
  }, [
    app.activeProject,
    app.findings,
    app.zeroRuns,
    app.shieldInspections,
    app.actions,
    app.reports,
    projectId,
  ]);
}
