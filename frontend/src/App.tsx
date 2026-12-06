// Which screen shows for which address, and who is allowed to see it.

import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { AppShell } from "./components/AppShell";
import { AssistantPage } from "./pages/AssistantPage";
import { LoginPage } from "./pages/LoginPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SignupPage } from "./pages/SignupPage";
import { TransactionsPage } from "./pages/TransactionsPage";

function LoggedInOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === "checking") {
    return <p className="loading page-loading">Loading…</p>;
  }
  if (status === "logged-out") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function LoggedOutOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === "checking") {
    return <p className="loading page-loading">Loading…</p>;
  }
  if (status === "logged-in") {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoggedOutOnly><LoginPage /></LoggedOutOnly>} />
      <Route path="/signup" element={<LoggedOutOnly><SignupPage /></LoggedOutOnly>} />
      <Route element={<LoggedInOnly><AppShell /></LoggedInOnly>}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
