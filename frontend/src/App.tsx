import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ChatCompanion } from "@/components/chat/ChatCompanion";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { ThemeProvider } from "@/lib/theme";
import { AdminPage } from "@/pages/AdminPage";
import { AdvocatesPage } from "@/pages/AdvocatesPage";
import { AiLawyerPage } from "@/pages/AiLawyerPage";
import { AiToolsPage } from "@/pages/AiToolsPage";
import { AuthPage } from "@/pages/AuthPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DocumentBuilderPage } from "@/pages/DocumentBuilderPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { LandingPage } from "@/pages/LandingPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { TemplatesPage } from "@/pages/TemplatesPage";

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/app" element={<AppShell companionSlot={<ChatCompanion />} />}>
                <Route index element={<DashboardPage />} />
                <Route path="templates" element={<TemplatesPage />} />
                <Route path="builder/:slug" element={<DocumentBuilderPage />} />
                <Route path="documents" element={<DocumentsPage />} />
                <Route path="ai-lawyer" element={<AiLawyerPage />} />
                <Route path="ai-tools" element={<AiToolsPage />} />
                <Route path="advocates" element={<AdvocatesPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="admin" element={<AdminPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
