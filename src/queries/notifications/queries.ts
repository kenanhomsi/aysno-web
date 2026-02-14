import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchNotifications } from "@/services/notifications";
import { queryKeys } from "@/queryKeys";
import { useAuth } from "@/providers/AuthProvider";

const PAGE_SIZE = 10;

export function useNotificationsQuery(
  page = 1,
  unreadOnly = false
) {
  const { user } = useAuth();
  const userId = user?.id ?? "";

  return useQuery({
    queryKey: [...queryKeys.notifications.list(userId), { page, unreadOnly }],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchNotifications({
        userId,
        offset,
        limit: PAGE_SIZE,
        unreadOnly,
      });
      return {
        data: result.data,
        count: result.count,
      };
    },
    placeholderData: keepPreviousData,
    enabled: !!userId,
    staleTime: 30 * 1000,
  });
}

export { PAGE_SIZE as NOTIFICATIONS_PAGE_SIZE };
