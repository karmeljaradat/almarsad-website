import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { AuthProvider } from "@/auth/AuthContext";
import { ThemeProvider } from "@/hooks/ThemeContext";
import { AdminProtectedRoute } from "@/auth/ProtectedRoute";
import { ScrollToTop } from "./components/ScrollToTop";

// Public pages
import Index from "./pages/Index";
import Incidents from "./pages/Incidents";
import IncidentDetail from "./pages/IncidentDetail";
import MapPage from "./pages/MapPage";
import Analytics from "./pages/Analytics";
import About from "./pages/About";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";

// Admin pages
import Login from "./pages/AdminManagment/Login";
import Dashboard from "./pages/AdminManagment/Dashboard";
import UsersManagement from "./pages/AdminManagment/UsersManagement";
import CityManagement from "./pages/AdminManagment/CityManagement";
import NewsManagement from "./pages/AdminManagment/NewsManagement";
import ReportsManagement from "./pages/AdminManagment/ReportsManagement";
import LegalReview from "./pages/AdminManagment/LegalReview";
import FinalReportsApproval from "./pages/AdminManagment/FinalReportsApproval";
import FinalReportDetail from "./pages/AdminManagment/FinalReportDetail";
import ActivitiesMonitor from "./pages/AdminManagment/ActivitiesMonitor";
import AIClassification from "./pages/AdminManagment/AIClassification";
import AdminProfile from "./pages/AdminManagment/AdminProfile";

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>

              {/* ── Public ── */}
              <Route path="/" element={<Index />} />
              <Route path="/incidents" element={<Incidents />} />
              <Route path="/incidents/:id" element={<IncidentDetail />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />

              {/* ── Admin Auth ── */}
              <Route path="/admin/login" element={<Login />} />

              {/* ── Admin: Shared ── */}
              <Route path="/admin/dashboard" element={
                <AdminProtectedRoute allowedRoles={['admin', 'manager', 'legal']}>
                  <Dashboard />
                </AdminProtectedRoute>
              } />

              {/* ── Admin: Admin only ── */}
              <Route path="/admin/users" element={
                <AdminProtectedRoute allowedRoles={['admin']}>
                  <UsersManagement />
                </AdminProtectedRoute>
              } />
              <Route path="/admin/cities" element={
                <AdminProtectedRoute allowedRoles={['admin']}>
                  <CityManagement />
                </AdminProtectedRoute>
              } />

              {/* ── Admin: Manager only ── */}
              <Route path="/admin/news" element={
                <AdminProtectedRoute allowedRoles={['manager']}>
                  <NewsManagement />
                </AdminProtectedRoute>
              } />
              <Route path="/admin/final-reports" element={
                <AdminProtectedRoute allowedRoles={['manager']}>
                  <FinalReportsApproval />
                </AdminProtectedRoute>
              } />
              <Route path="/admin/final-reports/:id" element={
                <AdminProtectedRoute allowedRoles={['manager']}>
                  <FinalReportDetail />
                </AdminProtectedRoute>
              } />
              <Route path="/admin/activities" element={
                <AdminProtectedRoute allowedRoles={['manager']}>
                  <ActivitiesMonitor />
                </AdminProtectedRoute>
              } />

              {/* ── Admin: Legal only ── */}
              <Route path="/admin/reports" element={
                <AdminProtectedRoute allowedRoles={['legal']}>
                  <ReportsManagement />
                </AdminProtectedRoute>
              } />
              <Route path="/admin/legal-review" element={
                <AdminProtectedRoute allowedRoles={['legal']}>
                  <LegalReview />
                </AdminProtectedRoute>
              } />

              {/* ── Admin: Admin + Legal ── */}
              <Route path="/admin/ai-classification" element={
                <AdminProtectedRoute allowedRoles={['admin', 'legal']}>
                  <AIClassification />
                </AdminProtectedRoute>
              } />

              {/*  Admin: Profile  */}
              <Route path="/admin/profile" element={
                <AdminProtectedRoute allowedRoles={['admin', 'manager', 'legal']}>
                  <AdminProfile />
                </AdminProtectedRoute>
              } />

              {/* ── 404 ── */}
              <Route path="*" element={<NotFound />} />

            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;