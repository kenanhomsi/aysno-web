import { useQueryClient } from "@tanstack/react-query";
import { markNotificationRead, markAllNotificationsRead } from "@/services/notifications";
import { queryKeys } from "@/queryKeys";
import { useAuth } from "@/providers/AuthProvider";
import { useMutationWithToast } from "@/hooks/useMutationWithToast";

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? "";

  return useMutationWithToast({
    mutationFn: (id: string) => markNotificationRead(id),
    successMessage: "Marked as read",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list(userId) });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? "";

  return useMutationWithToast({
    mutationFn: () => markAllNotificationsRead(userId),
    successMessage: "All marked as read",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list(userId) });
    },
  });
}
