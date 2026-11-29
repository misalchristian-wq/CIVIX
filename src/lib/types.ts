import type {
  IssueCategory,
  PriorityLevel,
  ReportStatus,
  UserRole,
} from "./constants";

export interface Profile {
  user_id: string;
  name: string;
  role: UserRole;
  created_at: string;
}

export interface InfrastructureReport {
  id: string;
  reporter_id: string;
  location: string;
  description: string;
  suggested_category: IssueCategory | null;
  suggested_priority: PriorityLevel | null;
  ai_reason: string | null;
  ai_status: "pending" | "completed" | "manual_review_needed";
  verified_category: IssueCategory | null;
  verified_priority: PriorityLevel | null;
  status: ReportStatus;
  decline_reason?: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  image_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  reporter?: { name: string } | null;
  assignments?: MaintenanceAssignment[];
}

export interface MaintenanceAssignment {
  id: string;
  report_id: string;
  assigned_to: string;
  assigned_by: string | null;
  assigned_at: string;
  completion_notes: string | null;
  completion_image_url?: string | null;
  assignee?: { user_id: string; name: string; role: UserRole } | null;
  report?: InfrastructureReport | null;
}

export interface StatusHistoryEntry {
  id: string;
  report_id: string;
  changed_by: string | null;
  previous_status: ReportStatus | null;
  new_status: ReportStatus;
  notes: string | null;
  changed_at: string;
  actor?: { name: string; role: UserRole } | null;
}

export interface AiClassificationResult {
  category: IssueCategory;
  priority: PriorityLevel;
  reason: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  report_id: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
