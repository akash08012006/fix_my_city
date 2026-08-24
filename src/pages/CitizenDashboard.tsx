import React, { useEffect, useState } from "react";
import { useAuth } from "../components/AuthContext";
import { useRouter } from "../components/Router";
import { Complaint } from "../types";
import { ComplaintCard } from "../components/ComplaintCard";
import { Plus, Filter, RefreshCw, AlertCircle, FileText, CheckCircle, Clock } from "lucide-react";

export function CitizenDashboard() {
  const { profile } = useAuth();
  const { navigate } = useRouter();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const fetchComplaints = async (isFirstLoad = false) => {
    if (!profile) return;
    if (isFirstLoad) setLoading(true);
    try {
      const headers: any = { "Content-Type": "application/json" };
      headers["x-user-id"] = profile.uid;
      headers["x-user-role"] = profile.role;

      const res = await fetch("/api/complaints", { headers });
      if (!res.ok) {
        throw new Error("Failed to load complaints from database");
      }
      const data = await res.json();
      setComplaints(data);
      setError("");
    } catch (err: any) {
      console.error("Error loading complaints:", err);
      setError(err.message || "Unable to sync complaints. DB connection issue.");
    } finally {
      if (isFirstLoad) setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints(true);

    const interval = setInterval(() => {
      fetchComplaints(false);
    }, 3000);

    return () => clearInterval(interval);
  }, [profile]);

  // Apply filters client-side
  useEffect(() => {
    let result = [...complaints];

    if (statusFilter !== "all") {
      result = result.filter((c) => c.status === statusFilter);
    }

    if (categoryFilter !== "all") {
      result = result.filter((c) => c.category === categoryFilter);
    }

    setFilteredComplaints(result);
  }, [complaints, statusFilter, categoryFilter]);

  // Summary statistics for citizen
  const stats = {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === "Pending").length,
    inProgress: complaints.filter((c) => c.status === "In Progress").length,
    resolved: complaints.filter((c) => c.status === "Resolved").length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight font-display mb-1">
            My Citizen Portal
          </h1>
          <p className="text-slate-500 font-medium">
            Welcome back, <strong className="text-slate-700">{profile?.name}</strong>. Track your submitted civic complaints here.
          </p>
        </div>
        <button
          onClick={() => navigate("/submit-complaint")}
          className="inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-2xl shadow-lg shadow-teal-100 hover:shadow-teal-200 transition-all duration-200 cursor-pointer shrink-0 md:self-end"
        >
          <Plus className="w-5 h-5 mr-2" />
          Report Civic Issue
        </button>
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Filed</p>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-3xl font-black mt-1 text-slate-900">{stats.total}</p>
          <p className="text-xs text-teal-600 font-semibold mt-2">Active portal metrics</p>
        </div>

        {/* Pending */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending AI Triage</p>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-black mt-1 text-amber-600">{stats.pending}</p>
          <p className="text-xs text-slate-500 font-semibold mt-2">Requires manual check</p>
        </div>

        {/* In Progress */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active (In Progress)</p>
            <RefreshCw className="w-4 h-4 text-blue-500 animate-spin-slow" />
          </div>
          <p className="text-3xl font-black mt-1 text-blue-600">{stats.inProgress}</p>
          <p className="text-xs text-slate-500 font-semibold mt-2">Field teams deployed</p>
        </div>

        {/* Resolved */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Resolved Monthly</p>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-black mt-1 text-emerald-600">{stats.resolved}</p>
          <p className="text-xs text-emerald-600 font-semibold mt-2">98% AI accuracy rate</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl flex gap-3 text-sm font-medium">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2 text-slate-600">
          <Filter className="w-4.5 h-4.5 text-slate-400" />
          <span className="text-sm font-bold tracking-tight">Filter Complaints:</span>
        </div>
        
        <div className="flex flex-wrap gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Categories</option>
              <option value="Sanitation">Sanitation</option>
              <option value="Roads">Roads</option>
              <option value="Water Supply">Water Supply</option>
              <option value="Electricity">Electricity</option>
              <option value="Public Safety">Public Safety</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid / Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-6 w-20 bg-slate-200 rounded-md" />
                <div className="h-6 w-16 bg-slate-200 rounded-md" />
              </div>
              <div className="h-6 w-3/4 bg-slate-200 rounded-lg" />
              <div className="space-y-2">
                <div className="h-4 w-full bg-slate-200 rounded-md" />
                <div className="h-4 w-5/6 bg-slate-200 rounded-md" />
              </div>
              <div className="pt-4 border-t border-slate-50 space-y-2">
                <div className="h-4 w-1/2 bg-slate-100 rounded-md" />
                <div className="h-4 w-1/3 bg-slate-100 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredComplaints.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredComplaints.map((complaint) => (
            <ComplaintCard key={complaint.id} complaint={complaint} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-xl shadow-sm p-8">
          <div className="w-16 h-16 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Plus className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No complaints found</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">
            {statusFilter !== "all" || categoryFilter !== "all" 
              ? "No complaints match your active filters. Try resetting them." 
              : "You haven't filed any civic complaints yet. Tap below to submit your first report."}
          </p>
          {(statusFilter !== "all" || categoryFilter !== "all") ? (
            <button
              onClick={() => { setStatusFilter("all"); setCategoryFilter("all"); }}
              className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all"
            >
              Reset Filters
            </button>
          ) : (
            <button
              onClick={() => navigate("/submit-complaint")}
              className="inline-flex items-center px-5 py-2.5 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-md transition-all cursor-pointer"
            >
              Report Civic Issue
            </button>
          )}
        </div>
      )}
    </div>
  );
}
