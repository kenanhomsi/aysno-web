export const isRetryableError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") return false;
  const e = error as { name?: string; message?: string; status?: number; code?: string };

  if (e.name === "AbortError" || e.message?.includes("aborted")) return true;
  if (
    e.status === 401 ||
    e.code === "PGRST301" ||
    e.message?.toLowerCase().includes("jwt") ||
    e.message?.toLowerCase().includes("token")
  )
    return true;
  if (
    e.message?.toLowerCase().includes("network") ||
    e.message?.toLowerCase().includes("fetch")
  )
    return true;
  return false;
};

export const isAuthError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") return false;
  const e = error as { status?: number; code?: string; message?: string };
  return (
    e.status === 401 ||
    e.code === "PGRST301" ||
    e.message?.toLowerCase().includes("jwt") ||
    e.message?.toLowerCase().includes("token") ||
    e.message?.toLowerCase().includes("unauthorized") === true
  );
};

export const getErrorMessage = (error: unknown): string => {
  if (!error) return "An unknown error occurred";
  if (typeof error === "string") return error;
  const e = error as { message?: string; error?: { message?: string } };
  if (e.message) return e.message;
  if (e.error?.message) return e.error.message;
  if (isAuthError(error)) return "Authentication failed. Please log in again.";
  return "An error occurred. Please try again.";
};
