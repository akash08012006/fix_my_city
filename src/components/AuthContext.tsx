import React, { createContext, useContext, useState, useEffect } from "react";
import { UserProfile, UserRole } from "../types";

type AuthContextType = {
  user: { uid: string; email: string } | null;
  profile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  logout: async () => {},
  loginWithEmail: async () => {},
  signupWithEmail: async () => {},
  loginWithGoogle: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem("fmc_profile");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const user = profile ? { uid: profile.uid, email: profile.email } : null;

  useEffect(() => {
    setLoading(false);
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to log in");
      }
      const data = await res.json();
      setProfile(data);
      localStorage.setItem("fmc_profile", JSON.stringify(data));
    } catch (error) {
      setLoading(false);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signupWithEmail = async (name: string, email: string, password: string, role: UserRole) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to sign up");
      }
      const data = await res.json();
      setProfile(data);
      localStorage.setItem("fmc_profile", JSON.stringify(data));
    } catch (error) {
      setLoading(false);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    return new Promise<void>(async (resolve, reject) => {
      try {
        const res = await fetch("/api/auth/google/url");
        if (!res.ok) {
          throw new Error("Failed to load Google Auth URL from server");
        }
        const { url } = await res.json();

        const handleMessage = (event: MessageEvent) => {
          const origin = event.origin;
          if (!origin.endsWith(".run.app") && !origin.includes("localhost") && !origin.includes("127.0.0.1")) {
            return;
          }

          if (event.data?.type === "OAUTH_AUTH_SUCCESS" && event.data.user) {
            setProfile(event.data.user);
            localStorage.setItem("fmc_profile", JSON.stringify(event.data.user));
            window.removeEventListener("message", handleMessage);
            setLoading(false);
            resolve();
          } else if (event.data?.type === "OAUTH_AUTH_FAILURE") {
            window.removeEventListener("message", handleMessage);
            setLoading(false);
            reject(new Error(event.data.error || "Google authentication failed"));
          }
        };

        window.addEventListener("message", handleMessage);

        const authWindow = window.open(
          url,
          "google_oauth_popup",
          "width=500,height=650"
        );

        if (!authWindow) {
          window.removeEventListener("message", handleMessage);
          setLoading(false);
          reject(new Error("Popup blocked. Please enable popups for this site to sign in with Google."));
          return;
        }

        const timer = setInterval(() => {
          if (authWindow.closed) {
            clearInterval(timer);
            setTimeout(() => {
              window.removeEventListener("message", handleMessage);
              setLoading(false);
              if (!localStorage.getItem("fmc_profile")) {
                reject(new Error("Google Sign-In window was closed."));
              }
            }, 500);
          }
        }, 1000);

      } catch (error) {
        setLoading(false);
        reject(error);
      }
    });
  };

  const logout = async () => {
    setLoading(true);
    setProfile(null);
    localStorage.removeItem("fmc_profile");
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout, loginWithEmail, signupWithEmail, loginWithGoogle }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
