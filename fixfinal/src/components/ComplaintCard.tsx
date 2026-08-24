import React, { useState } from "react";
import { Complaint, ComplaintStatus } from "../types";
import { StatusBadge, PriorityBadge } from "./StatusBadge";
import { MapPin, Calendar, User, ChevronDown, CheckCircle2, Clock, AlertTriangle } from "lucide-react";

interface ComplaintCardProps {
  key?: string;
  complaint: Complaint;
  isAdmin?: boolean;
  onStatusChange?: (complaintId: string, newStatus: ComplaintStatus) => Promise<void>;
}

export function ComplaintCard({ complaint, isAdmin = false, onStatusChange }: ComplaintCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);

  const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!onStatusChange) return;
    const newStatus = e.target.value as ComplaintStatus;
    setIsUpdating(true);
    try {
      await onStatusChange(complaint.id, newStatus);
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  // Safe date formatter
  const formatDate = (timestamp: any) => {
    if (!timestamp) return "";
    let date: Date;
    if (timestamp.toDate) {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else {
      date = new Date(timestamp);
    }
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Category badge colors from Professional Polish design
  let categoryBadgeClass = "bg-slate-100 text-slate-700";
  switch (complaint.category) {
    case "Water Supply":
      categoryBadgeClass = "bg-blue-100 text-blue-700";
      break;
    case "Electricity":
      categoryBadgeClass = "bg-yellow-100 text-yellow-700";
      break;
    case "Roads":
      categoryBadgeClass = "bg-purple-100 text-purple-700";
      break;
    case "Sanitation":
      categoryBadgeClass = "bg-emerald-100 text-emerald-700";
      break;
    case "Public Safety":
      categoryBadgeClass = "bg-rose-100 text-rose-700";
      break;
    default:
      categoryBadgeClass = "bg-slate-100 text-slate-700";
  }

  return (
    <div 
      id={`complaint-${complaint.id}`}
      className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between"
    >
      <div>
        {/* Card Header image if exists */}
        {complaint.imageUrl && (
          <div 
            className="w-full h-48 overflow-hidden relative group cursor-pointer"
            onClick={() => setShowImageModal(true)}
          >
            <img 
              src={complaint.imageUrl} 
              alt={complaint.title} 
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
              <span className="text-white text-xs font-semibold bg-black/60 px-3 py-1.5 rounded-full backdrop-blur-sm">
                Click to expand
              </span>
            </div>
          </div>
        )}

        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            {/* Category tag */}
            <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider ${categoryBadgeClass}`}>
              {complaint.category}
            </span>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={complaint.priority} />
              <StatusBadge status={complaint.status} />
            </div>
          </div>

          <h3 className="text-lg font-bold text-slate-900 leading-snug tracking-tight mb-2 hover:text-teal-600 transition-colors">
            {complaint.title}
          </h3>

          <p className="text-sm text-slate-600 leading-relaxed mb-5 whitespace-pre-line">
            {complaint.description}
          </p>
        </div>
      </div>

      {/* Card Footer */}
      <div className="px-6 pb-6 pt-4 border-t border-slate-50 bg-slate-50/50 flex flex-col gap-3">
        {/* Info Rows */}
        <div className="grid grid-cols-1 gap-2 text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{complaint.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{formatDate(complaint.createdAt)}</span>
          </div>
          {isAdmin && complaint.userName && (
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">Reported by: <strong className="text-slate-700">{complaint.userName}</strong></span>
            </div>
          )}
        </div>

        {/* Admin status change dropdown */}
        {isAdmin && onStatusChange && (
          <div className="mt-2 pt-3 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Update Status
            </label>
            <div className="relative">
              <select
                disabled={isUpdating}
                value={complaint.status}
                onChange={handleStatusChange}
                className="block w-full bg-white border border-slate-200 text-slate-700 py-1.5 pl-3 pr-8 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 appearance-none disabled:opacity-50 cursor-pointer"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Image Modal */}
      {showImageModal && complaint.imageUrl && (
        <div 
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowImageModal(false)}
        >
          <div className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl bg-slate-900 p-1">
            <img 
              src={complaint.imageUrl} 
              alt={complaint.title} 
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[80vh] object-contain rounded-xl"
            />
            <button 
              className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors focus:outline-none"
              onClick={() => setShowImageModal(false)}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
