import React, { useEffect, useState } from "react";
import { useAuth } from "../components/AuthContext";
import { Complaint, ComplaintStatus } from "../types";
import { ComplaintCard } from "../components/ComplaintCard";
import { 
  FileText, Clock, RefreshCw, CheckCircle, Filter, Search, 
  LayoutGrid, List, AlertCircle, RefreshCcw, TrendingUp, Sparkles 
} from "lucide-react";

export function AdminDashboard() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filtering & layout state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case "Water Supply": return "bg-blue-100 text-blue-700";
      case "Electricity": return "bg-yellow-100 text-yellow-700";
      case "Roads": return "bg-purple-100 text-purple-700";
      case "Sanitation": return "bg-emerald-100 text-emerald-700";
      case "Public Safety": return "bg-rose-100 text-rose-700";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  const fetchComplaints = async (isFirstLoad = false) => {
    if (isFirstLoad) setLoading(true);
    try {
      const headers: any = { "Content-Type": "application/json" };
      if (profile) {
        headers["x-user-id"] = profile.uid;
        headers["x-user-role"] = profile.role;
      }
      const res = await fetch("/api/complaints", { headers });
      if (!res.ok) {
        throw new Error("Failed to load complaints from backend");
      }
      const data = await res.json();
      setComplaints(data);
      setError("");
    } catch (err: any) {
      console.error("Error loading complaints:", err);
      setError(err.message || "Unable to fetch complaints from backend database.");
    } finally {
      if (isFirstLoad) setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints(true);

    // Dynamic 3-second polling for true real-time updates
    const interval = setInterval(() => {
      fetchComplaints(false);
    }, 3000);

    return () => clearInterval(interval);
  }, [profile]);

  // Filter complaints client-side
  useEffect(() => {
    let result = [...complaints];

    if (statusFilter !== "all") {
      result = result.filter((c) => c.status === statusFilter);
    }

    if (categoryFilter !== "all") {
      result = result.filter((c) => c.category === categoryFilter);
    }

    if (priorityFilter !== "all") {
      result = result.filter((c) => c.priority === priorityFilter);
    }

    if (searchQuery.trim() !== "") {
      const queryLower = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(queryLower) ||
          c.description.toLowerCase().includes(queryLower) ||
          c.location.toLowerCase().includes(queryLower) ||
          (c.userName && c.userName.toLowerCase().includes(queryLower))
      );
    }

    setFilteredComplaints(result);
  }, [complaints, statusFilter, categoryFilter, priorityFilter, searchQuery]);

  // Update status in MongoDB/Backend
  const handleStatusChange = async (complaintId: string, newStatus: ComplaintStatus) => {
    try {
      const res = await fetch(`/api/complaints/${complaintId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        throw new Error("Failed to update status");
      }
      // Instantly update the state locally to avoid lagging UI
      setComplaints(prev => prev.map(c => c.id === complaintId ? { ...c, status: newStatus } : c));
    } catch (err) {
      console.error("Failed to update status on backend:", err);
      alert("Error: Unable to update complaint status.");
    }
  };

  // Stats summary calculation
  const stats = {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === "Pending").length,
    inProgress: complaints.filter((c) => c.status === "In Progress").length,
    resolved: complaints.filter((c) => c.status === "Resolved").length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800 uppercase tracking-wide">
              Staff Administrator Portal
            </span>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1 text-xs text-slate-500 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              AI Automated Categorization
            </div>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight font-display">
            City Resolution Desk
          </h1>
          <p className="text-slate-500 font-medium">
            Monitor, prioritize, and resolve civic complaints across all city sectors.
          </p>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Complaints</p>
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
          <div>
            <p className="font-bold">Database Access Restricted</p>
            <p className="text-xs mt-0.5">{error} Please ensure firestore.rules allows read access for admin users.</p>
          </div>
        </div>
      )}

      {/* Control Panel: Search & Filters */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm mb-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          
          {/* Search bar */}
          <div className="relative w-full lg:max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4.5 h-4.5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, desc, user or location..."
              className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:bg-white transition-all"
            />
          </div>

          {/* View Mode Toggle & Clear Filter option */}
          <div className="flex items-center justify-end gap-3 w-full lg:w-auto shrink-0">
            <div className="bg-slate-100 rounded-xl p-1 flex items-center gap-1">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "grid" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-600"
                }`}
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "table" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-600"
                }`}
                title="Table List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setStatusFilter("all");
                setCategoryFilter("all");
                setPriorityFilter("all");
                setSearchQuery("");
              }}
              className="px-3.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              Reset Panel
            </button>
          </div>
        </div>

        {/* Multi Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          {/* Filter Status */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Filter Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 w-full cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {/* Filter Category */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Filter Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 w-full cursor-pointer"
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

          {/* Filter Priority */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              Filter Priority
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 w-full cursor-pointer"
            >
              <option value="all">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Panel Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm animate-pulse space-y-4">
              <div className="h-6 w-1/4 bg-slate-200 rounded" />
              <div className="h-6 w-3/4 bg-slate-200 rounded" />
              <div className="space-y-2">
                <div className="h-4 w-full bg-slate-200 rounded" />
                <div className="h-4 w-5/6 bg-slate-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredComplaints.length > 0 ? (
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredComplaints.map((complaint) => (
              <ComplaintCard 
                key={complaint.id} 
                complaint={complaint} 
                isAdmin={true} 
                onStatusChange={handleStatusChange} 
              />
            ))}
          </div>
        ) : (
          /* Table list view */
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Report</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Sector / Category</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Citizen</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Priority</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status Triage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-800 text-sm max-w-xs truncate">{c.title}</div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{c.location}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider ${getCategoryBadgeClass(c.category)}`}>
                          {c.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 font-semibold">
                        {c.userName || "Unknown Citizen"}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center text-xs font-bold ${
                          c.priority === "High" ? "text-rose-600" :
                          c.priority === "Medium" ? "text-amber-600" : "text-slate-500"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            c.priority === "High" ? "bg-rose-500" :
                            c.priority === "Medium" ? "bg-amber-500" : "bg-slate-400"
                          }`} />
                          {c.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={c.status}
                            onChange={async (e) => await handleStatusChange(c.id, e.target.value as ComplaintStatus)}
                            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-xl shadow-sm p-8">
          <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">Clean desk! No complaints</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mb-4">
            No complaints match your filters or search term, or no issues have been reported.
          </p>
          {(statusFilter !== "all" || categoryFilter !== "all" || priorityFilter !== "all" || searchQuery !== "") && (
            <button
              onClick={() => {
                setStatusFilter("all");
                setCategoryFilter("all");
                setPriorityFilter("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
            >
              Clear Search & Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
