import React from "react";
import { useRouter } from "./Router";
import { useAuth } from "./AuthContext";
import { Map, Home, AlertTriangle } from "lucide-react";

export function NotFound() {
  const { profile } = useAuth();
  const { navigate } = useRouter();

  const handleHomeClick = () => {
    if (profile) {
      if (profile.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } else {
      navigate("/login");
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-100 shadow-xl p-8 sm:p-10 text-center">
        <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-black text-slate-900 tracking-tight font-display mb-2">404</h1>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Sector Not Found</h2>
        <p className="text-sm text-slate-500 mb-8 leading-relaxed">
          The street, sector, or resource page you are trying to visit is not in our city registry. Let us guide you back home.
        </p>
        <button
          onClick={handleHomeClick}
          className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-bold rounded-2xl text-white bg-teal-600 hover:bg-teal-700 shadow-lg shadow-teal-100 transition-all cursor-pointer w-full"
        >
          <Home className="w-4.5 h-4.5 mr-2" />
          Back to Portal Home
        </button>
      </div>
    </div>
  );
}
