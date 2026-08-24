import React, { useEffect } from "react";
import { useAuth } from "./AuthContext";
import { useRouter } from "./Router";
import { UserRole } from "../types";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRole?: UserRole;
}

export function ProtectedRoute({ children, allowedRole }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        // Not authenticated, send to login
        navigate("/login");
      } else if (allowedRole && profile && profile.role !== allowedRole) {
        // Role mismatch, redirect to safe space
        if (profile.role === "admin") {
          navigate("/admin");
        } else {
          navigate("/dashboard");
        }
      }
    }
  }, [user, profile, loading, allowedRole]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="w-10 h-10 text-teal-600 animate-spin" />
          <p className="text-slate-500 font-medium text-sm animate-pulse">Loading FixMyCity secure session...</p>
        </div>
      </div>
    );
  }

  // Double check auth before mounting child
  if (!user) {
    return null;
  }

  if (allowedRole && profile && profile.role !== allowedRole) {
    return null;
  }

  return <>{children}</>;
}
