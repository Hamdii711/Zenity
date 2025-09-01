import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "./context/AuthContext";
import AuthPortal from "./pages/AuthPortal";
import LoginClient from "./pages/LoginClient";
import LoginSalon from "./pages/LoginSalon";
import SalonOnboarding from "./pages/SalonOnboarding";
import SalonDashboard from "./pages/salon/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import ManageSalon from "./pages/salon/ManageSalon";
import PublicSalonPage from "./pages/PublicSalonPage";
import Salons from "./pages/Salons";
import SalonAppointments from "./pages/salon/Appointments";
import { Header } from "./components/Header";
import ClientProfile from "./pages/client/Profile";
import AdminDashboard from "./pages/admin/Dashboard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Header />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<AuthPortal />} />
            <Route path="/login/client" element={<LoginClient />} />
            <Route path="/login/salon" element={<LoginSalon />} />
            <Route path="/salon/onboarding" element={<SalonOnboarding />} />
            <Route path="/salon/:salonId" element={<PublicSalonPage />} />
            <Route 
              path="/salons"
              element={
                <ProtectedRoute role="client">
                  <Salons />
                </ProtectedRoute>
              }
            />
            <Route 
              path="/client/profile"
              element={
                <ProtectedRoute role="client">
                  <ClientProfile />
                </ProtectedRoute>
              }
            />
            <Route 
              path="/salon/dashboard" 
              element={
                <ProtectedRoute role="salon">
                  <SalonDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/salon/manage" 
              element={
                <ProtectedRoute role="salon">
                  <ManageSalon />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/salon/appointments" 
              element={
                <ProtectedRoute role="salon">
                  <SalonAppointments />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/dashboard" 
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;