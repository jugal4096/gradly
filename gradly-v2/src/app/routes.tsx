import { useEffect } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import LoginPage from "../features/auth/LoginPage";
import LegalPage from "../features/legal/LegalPage";
import ProtectedRoute from "../features/auth/ProtectedRoute";
import StudentPlatform from "../features/dashboard/StudentPlatform";
import CommunitiesVerifyPage from "../features/dashboard/CommunitiesVerifyPage";
import AcademicSetupPage from "../features/dashboard/AcademicSetupPage";
import { useAuth } from "../features/auth/AuthContext";
import WorkspaceLoader from "../features/auth/WorkspaceLoader";

function HomePage() {
  const { user, isGuest, loading } = useAuth();
  if (loading) return <WorkspaceLoader message="Restoring your Gradly session" />;
  if (user) return <Navigate to="/dashboard" replace />;
  if (isGuest) return <Navigate to="/dashboard" replace />;
  return <LoginPage />;
}

function NotFoundPage() {
  return <main className="not-found"><h1>404</h1><p>We couldn't find that Gradly page.</p><a href="/">Return home</a></main>;
}

export default function AppRoutes() {
  const navigate = useNavigate();
  useEffect(() => {
    const onPageShow = () => { if (window.location.pathname === "/login") navigate("/", { replace: true }); };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [navigate]);
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<Navigate to="/" replace />} />
    <Route path="/terms" element={<LegalPage type="terms" />} />
    <Route path="/privacy" element={<LegalPage type="privacy" />} />
    <Route path="/community/verify" element={<CommunitiesVerifyPage />} />
    <Route path="/academic-setup" element={<ProtectedRoute><AcademicSetupPage /></ProtectedRoute>} />
    <Route path="/exam-profile" element={<ProtectedRoute><Navigate to="/dashboard" replace /></ProtectedRoute>} />
    <Route path="/dashboard" element={<ProtectedRoute><StudentPlatform /></ProtectedRoute>} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}
