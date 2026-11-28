type ValidationError = {
  loc?: (string | number)[];
  msg?: string;
};

/** Turn FastAPI error payloads into a user-readable string. */
export function formatApiError(detail: unknown, fallback = "Request failed"): string {
  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail.map((item) => {
      if (typeof item === "string") {
        return item;
      }
      if (item && typeof item === "object" && "msg" in item) {
        const err = item as ValidationError;
        const field = err.loc?.slice(-1)[0];
        const label = field != null ? String(field) : "field";
        return `${label}: ${err.msg ?? "invalid value"}`;
      }
      return null;
    }).filter(Boolean);

    if (messages.length > 0) {
      return messages.join("; ");
    }
  }

  if (detail && typeof detail === "object" && "message" in detail) {
    return String((detail as { message: unknown }).message);
  }

  return fallback;
}
