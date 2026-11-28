/**
 * Shared formatting utilities for RagnaroK Sentinel frontend.
 * Handles regulatory reference numbers, dates, status strings, and timestamps.
 */

/**
 * Smart-truncate a long regulatory reference number for display.
 * e.g. "26-2027/650DR.STR.REC.54/21-04-048/2" → "26-2027/650DR…048/2"
 */
export function formatRefNum(ref: string | undefined | null, maxLen: number = 28): string {
  if (!ref) return "Unknown Ref";
  if (ref.length <= maxLen) return ref;

  // Try to keep the beginning and end portions visible
  const keepStart = Math.ceil(maxLen * 0.55);
  const keepEnd = maxLen - keepStart - 1; // 1 char for ellipsis
  return ref.slice(0, keepStart) + "…" + ref.slice(-keepEnd);
}

/**
 * Format a raw date string into a more readable format.
 * Handles ISO strings, "DD/MM/YYYY" formats, or returns the original if unparseable.
 */
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return "—";

  // If it looks like a full ISO timestamp, parse it
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime()) && dateStr.includes("-") && dateStr.length >= 10) {
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  // If it's already a short readable string, return as-is
  if (dateStr.length <= 20) return dateStr;

  // Truncate overly long date strings
  return dateStr.slice(0, 20) + "…";
}

/**
 * Format a status enum string for display.
 * Replaces ALL underscores and applies title-casing.
 * "VERIFIED_PASS" → "Verified Pass"
 * "PENDING_HUMAN_APPROVAL" → "Pending Human Approval"
 */
export function formatStatus(status: string | undefined | null): string {
  if (!status) return "Unknown";
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Convert a timestamp string to a relative time description.
 * e.g. "2026-06-28T01:24:00" → "3 hours ago"
 */
export function timeAgo(timestamp: string | undefined | null): string {
  if (!timestamp) return "—";

  const date = new Date(timestamp);
  if (isNaN(date.getTime())) return timestamp; // fallback to raw string

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}
