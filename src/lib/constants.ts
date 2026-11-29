export const USER_ROLES = [
  "Resident",
  "Administrator",
  "Maintenance Personnel",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ISSUE_CATEGORIES = [
  "Road and Sidewalk",
  "Street Lighting",
  "Drainage",
  "Public Facilities",
  "General Maintenance",
] as const;

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];

export const PRIORITY_LEVELS = ["Low", "Medium", "High"] as const;

export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const REPORT_STATUSES = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Declined",
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const CATEGORY_DESCRIPTIONS: Record<IssueCategory, string> = {
  "Road and Sidewalk": "Damaged roads, potholes, broken sidewalks, and similar concerns",
  "Street Lighting": "Malfunctioning or damaged public streetlights",
  Drainage: "Blocked drainage systems, damaged canals, and related infrastructure concerns",
  "Public Facilities": "Damaged public benches, waiting sheds, and other city-maintained facilities",
  "General Maintenance": "Other infrastructure concerns requiring administrator review",
};

export const PRIORITY_DESCRIPTIONS: Record<PriorityLevel, string> = {
  Low: "Minor concerns with limited immediate impact",
  Medium: "Infrastructure problems affecting normal public activities",
  High: "Potentially hazardous conditions requiring prompt human assessment",
};

export const STATUS_DESCRIPTIONS: Record<ReportStatus, string> = {
  Submitted: "The concern has been successfully recorded.",
  "Under Review": "An administrator is evaluating the report.",
  Assigned: "The report has been assigned to responsible personnel.",
  "In Progress": "Maintenance personnel are addressing the concern.",
  Resolved: "The assigned work has been completed and recorded.",
  Declined: "Report was declined by an administrator with a recorded reason.",
};
