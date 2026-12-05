import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from '@/modules/landing/LandingPage';

const AppProvider = lazy(() =>
  import('./AppProvider').then((m) => ({ default: m.AppProvider })),
);
const AppLayout = lazy(() =>
  import('@/layouts/AppLayout').then((m) => ({ default: m.AppLayout })),
);
const DashboardPage = lazy(() =>
  import('@/modules/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ProjectsPage = lazy(() =>
  import('@/modules/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
);
const ZeroPage = lazy(() =>
  import('@/modules/zero/ZeroPage').then((m) => ({ default: m.ZeroPage })),
);
const ShieldPage = lazy(() =>
  import('@/modules/shield/ShieldPage').then((m) => ({ default: m.ShieldPage })),
);
const EvidencePage = lazy(() =>
  import('@/modules/evidence/EvidencePage').then((m) => ({ default: m.EvidencePage })),
);
const ReportsPage = lazy(() =>
  import('@/modules/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const HistoryPage = lazy(() =>
  import('@/modules/history/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);

function RouteLoader() {
  return (
    <div className="min-h-screen bg-[#0B1014] text-[#EEF4FA] flex flex-col items-center justify-center p-6">
      <div className="w-48 space-y-3 text-center">
        <div className="h-[2px] w-full bg-[#2E3E4B]/50 overflow-hidden rounded-full">
          <div className="h-full w-1/2 bg-[#EE690B] animate-pulse rounded-full mx-auto" />
        </div>
        <p className="font-mono-tech text-[11px] text-[#BBD3EB]/75">Cargando módulo...</p>
      </div>
    </div>
  );
}

function WorkbenchShell() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <AppProvider>
        <AppLayout />
      </AppProvider>
    </Suspense>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/inicio" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<Navigate to="/app/zero" replace />} />
        <Route path="/app" element={<WorkbenchShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="zero" element={<ZeroPage />} />
          <Route path="shield" element={<ShieldPage />} />
          <Route path="evidence" element={<EvidencePage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="history" element={<HistoryPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
