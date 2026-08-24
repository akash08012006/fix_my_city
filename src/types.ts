export type UserRole = "citizen" | "admin";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: any;
}

export type ComplaintPriority = "Low" | "Medium" | "High";
export type ComplaintStatus = "Pending" | "In Progress" | "Resolved";

export interface Complaint {
  id: string;
  userId: string;
  userName?: string; // Cache the author name for simple dashboard rendering
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  imageUrl: string | null;
  location: string;
  createdAt: any; // Firebase Timestamp
}
