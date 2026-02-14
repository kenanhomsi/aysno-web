import { createClient } from "@/lib/supabase/client";
import { isAuthError } from "@/utils/api/errorHandling";

export async function retryWithSessionRefresh<T>(
  operation: () => Promise<T>,
  onError?: (error: unknown) => void
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (isAuthError(error)) {
      const supabase = createClient();
      const { error: refreshError } = await supabase.auth.refreshSession();
      if (!refreshError) {
        return await operation();
      }
    }
    onError?.(error);
    throw error;
  }
}
