import React, { useEffect } from "react";
import { RouterProvider, useRouter } from "./components/Router";
import { AuthProvider, useAuth } from "./components/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Navbar } from "./components/Navbar";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { CitizenDashboard } from "./pages/CitizenDashboard";
import { SubmitComplaint } from "./pages/SubmitComplaint";
import { AdminDashboard } from "./pages/AdminDashboard";
import { NotFound } from "./components/NotFound";

function MainApp() {
  const { path, navigate } = useRouter();
  const { user, profile, loading } = useAuth();

  // Handle default route and authenticated redirects
  useEffect(() => {
    if (!loading) {
      if (path === "/") {
        if (user) {
          navigate(profile?.role === "admin" ? "/admin" : "/dashboard");
        } else {
          navigate("/login");
        }
      } else if ((path === "/login" || path === "/signup") && user) {
        // Redirect authenticated user away from login/signup
        navigate(profile?.role === "admin" ? "/admin" : "/dashboard");
      }
    }
  }, [path, user, profile, loading]);

  const renderContent = () => {
    switch (path) {
      case "/":
        return null; // Handled by redirect useEffect
      case "/login":
        return <Login />;
      case "/signup":
        return <Signup />;
      case "/dashboard":
        return (
          <ProtectedRoute>
            <CitizenDashboard />
          </ProtectedRoute>
        );
      case "/submit-complaint":
        return (
          <ProtectedRoute>
            <SubmitComplaint />
          </ProtectedRoute>
        );
      case "/admin":
        return (
          <ProtectedRoute allowedRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        );
      default:
        return <NotFound />;
    }
  };

  // Hide main navbar on auth screens for clean immersive styling
  const showNavbar = path !== "/login" && path !== "/signup" && path !== "/";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {showNavbar && <Navbar />}
      <main className="flex-grow">
        {renderContent()}
      </main>
      
      {/* City footer */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400 font-medium tracking-tight mt-12 shrink-0">
        <p>© 2026 FixMyCity. Powered by Google AI Studio Gemini Hub. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </RouterProvider>
  );
}
