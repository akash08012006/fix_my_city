import React from "react";
import { ComplaintStatus, ComplaintPriority } from "../types";

interface StatusBadgeProps {
  status: ComplaintStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  let bgClass = "";

  switch (status) {
    case "Pending":
      bgClass = "bg-slate-100 text-slate-500";
      break;
    case "In Progress":
      bgClass = "bg-amber-100 text-amber-700";
      break;
    case "Resolved":
      bgClass = "bg-emerald-100 text-emerald-700";
      break;
    default:
      bgClass = "bg-slate-100 text-slate-500";
  }

  return (
    <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider ${bgClass}`}>
      {status}
    </span>
  );
}

interface PriorityBadgeProps {
  priority: ComplaintPriority;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  let dotClass = "bg-slate-300";

  switch (priority) {
    case "High":
      dotClass = "bg-red-500";
      break;
    case "Medium":
      dotClass = "bg-yellow-500";
      break;
    case "Low":
      dotClass = "bg-slate-300";
      break;
    default:
      dotClass = "bg-slate-300";
  }

  return (
    <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
      <div className={`w-2 h-2 rounded-full ${dotClass}`} />
      {priority}
    </div>
  );
}
