import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { fetchUsers, fetchUsersPaginated } from "@/services/users";
import { queryKeys } from "@/queryKeys";

const PAGE_SIZE = 10;

/** Paginated users query for the admin table. */
export function useUsersQuery(page = 1) {
  return useQuery({
    queryKey: [...queryKeys.users.list(), page],
    queryFn: async () => {
      const offset = (page - 1) * PAGE_SIZE;
      const result = await fetchUsersPaginated({ offset, limit: PAGE_SIZE });
      return {
        data: result.data,
        count: result.count,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export { PAGE_SIZE as USERS_PAGE_SIZE };

/** Fetches ALL users (non-paginated) for lookups like audit-log actor names. */
export function useAllUsersQuery() {
  return useQuery({
    queryKey: [...queryKeys.users.all, "all"],
    queryFn: fetchUsers,
    staleTime: 60 * 1000,
  });
}
