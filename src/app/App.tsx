import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './AppProvider';
import { AppLayout } from '@/layouts/AppLayout';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { EvidencePage } from '@/modules/evidence/EvidencePage';
import { HistoryPage } from '@/modules/history/HistoryPage';
import { LandingPage } from '@/modules/landing/LandingPage';
import { ProjectsPage } from '@/modules/projects/ProjectsPage';
import { ReportsPage } from '@/modules/reports/ReportsPage';
import { ShieldPage } from '@/modules/shield/ShieldPage';
import { ZeroPage } from '@/modules/zero/ZeroPage';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/inicio" element={<Navigate to="/" replace />} />
          <Route path="/login" element={<Navigate to="/app/zero" replace />} />
          <Route path="/app" element={<AppLayout />}>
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
    </AppProvider>
  );
}

export default App;
