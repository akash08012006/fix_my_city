import React, { useState } from "react";
import { useAuth } from "./AuthContext";
import { useRouter } from "./Router";
import { Shield, PlusCircle, LayoutDashboard, LogOut, FileText, Menu, X, User } from "lucide-react";

export function Navbar() {
  const { profile, logout } = useAuth();
  const { path, navigate } = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Failed to logout:", error);
    }
  };

  const isActive = (targetPath: string) => path === targetPath;

  const linkClass = (targetPath: string) => `
    inline-flex items-center px-3 py-2 text-sm font-semibold rounded-xl transition-all duration-200
    ${isActive(targetPath) 
      ? "bg-teal-50 text-teal-700 shadow-sm border border-teal-100" 
      : "text-slate-600 hover:text-teal-600 hover:bg-slate-50 border border-transparent"}
  `;

  const mobileLinkClass = (targetPath: string) => `
    flex items-center w-full px-4 py-3 text-base font-semibold rounded-xl transition-all duration-200
    ${isActive(targetPath) 
      ? "bg-teal-50 text-teal-700 shadow-sm border border-teal-100" 
      : "text-slate-600 hover:text-teal-600 hover:bg-slate-50 border border-transparent"}
  `;

  return (
    <nav className="h-16 bg-white border-b border-slate-200 sticky top-0 z-40 w-full shadow-sm flex items-center shrink-0">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Logo / Brand */}
        <div className="flex items-center">
          <button 
            onClick={() => navigate(profile ? (profile.role === "admin" ? "/admin" : "/dashboard") : "/login")}
            className="flex items-center gap-3 focus:outline-none text-left cursor-pointer"
          >
            <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center shrink-0">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-10V4m0 10V4m-4 6h4" />
              </svg>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-800 font-sans">
                FixMyCity
                {profile?.role === "admin" ? (
                  <span className="text-teal-600 italic text-sm font-semibold ml-1">Admin</span>
                ) : (
                  <span className="text-teal-600 italic text-sm font-semibold ml-1">Portal</span>
                )}
              </span>
            </div>
          </button>
        </div>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex md:items-center md:gap-4">
          {profile ? (
            <>
              {profile.role === "admin" ? (
                <button 
                  onClick={() => navigate("/admin")}
                  className={linkClass("/admin")}
                >
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Admin Portal
                </button>
              ) : (
                <>
                  <button 
                    onClick={() => navigate("/dashboard")}
                    className={linkClass("/dashboard")}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    My Complaints
                  </button>
                  <button 
                    onClick={() => navigate("/submit-complaint")}
                    className={linkClass("/submit-complaint")}
                  >
                    <PlusCircle className="w-4 h-4 mr-2" />
                    Report Civic Issue
                  </button>
                </>
              )}

              {/* Vertical Divider */}
              <span className="h-5 w-px bg-slate-200 mx-1" />

              {/* User badge styled exactly like Professional Polish admin badge */}
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Role: {profile.role === "admin" ? "Administrator" : "Citizen"}
                    </p>
                    <p className="text-sm font-medium text-slate-800 leading-none mt-0.5">{profile.name}</p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-600 font-bold text-sm uppercase shrink-0">
                    {profile.name.charAt(0)}
                  </div>
                </div>
                <button 
                  onClick={handleLogout}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-semibold rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => navigate("/login")}
                className={linkClass("/login")}
              >
                Log In
              </button>
              <button 
                onClick={() => navigate("/signup")}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-md shadow-md transition-all duration-200 cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white shadow-inner animate-fade-in">
          <div className="px-2 pt-2 pb-4 space-y-1">
            {profile ? (
              <>
                <div className="px-4 py-3 border-b border-slate-50 mb-2 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">
                    {profile.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="block text-base font-bold text-slate-800 leading-tight">
                      {profile.name}
                    </span>
                    <span className="block text-xs text-slate-500">{profile.email}</span>
                  </div>
                </div>

                {profile.role === "admin" ? (
                  <button 
                    onClick={() => { navigate("/admin"); setIsOpen(false); }}
                    className={mobileLinkClass("/admin")}
                  >
                    <LayoutDashboard className="w-5 h-5 mr-3 text-slate-400" />
                    Admin Portal
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={() => { navigate("/dashboard"); setIsOpen(false); }}
                      className={mobileLinkClass("/dashboard")}
                    >
                      <FileText className="w-5 h-5 mr-3 text-slate-400" />
                      My Complaints
                    </button>
                    <button 
                      onClick={() => { navigate("/submit-complaint"); setIsOpen(false); }}
                      className={mobileLinkClass("/submit-complaint")}
                    >
                      <PlusCircle className="w-5 h-5 mr-3 text-slate-400" />
                      Report Civic Issue
                    </button>
                  </>
                )}

                <button 
                  onClick={() => { handleLogout(); setIsOpen(false); }}
                  className="flex items-center w-full px-4 py-3 text-base font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-all duration-200"
                >
                  <LogOut className="w-5 h-5 mr-3 text-rose-500" />
                  Log Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 p-2">
                <button 
                  onClick={() => { navigate("/login"); setIsOpen(false); }}
                  className="w-full text-center px-4 py-2.5 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Log In
                </button>
                <button 
                  onClick={() => { navigate("/signup"); setIsOpen(false); }}
                  className="w-full text-center px-4 py-2.5 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
