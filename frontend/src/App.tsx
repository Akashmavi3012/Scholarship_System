import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { MethodologyPage } from "./pages/MethodologyPage";
import { StudentPortalPage } from "./pages/StudentPortalPage";
import { StudentRegisterPage } from "./pages/StudentRegisterPage";
import { AdminWorkspace } from "./pages/admin/AdminWorkspace";

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/methodology" element={<MethodologyPage />} />
            <Route path="/register" element={<StudentRegisterPage />} />
            <Route path="/login" element={<LoginPage mode="student" />} />
            <Route path="/admin/login" element={<LoginPage mode="admin" />} />
            <Route path="/portal" element={<StudentPortalPage />} />
            <Route path="/admin" element={<AdminWorkspace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
