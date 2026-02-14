import { useQueryClient } from "@tanstack/react-query";
import {
  adminCreateUser,
  adminUpdateUser,
  adminDeleteUser,
  type CreateUserPayload,
  type UpdateUserPayload,
} from "@/services/users";
import { queryKeys } from "@/queryKeys";
import { useMutationWithToast } from "@/hooks/useMutationWithToast";

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (payload: CreateUserPayload) => adminCreateUser(payload),
    successMessage: "User created successfully",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: ({ id, updates }: { id: string; updates: UpdateUserPayload }) =>
      adminUpdateUser(id, updates),
    successMessage: "User updated successfully",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutationWithToast({
    mutationFn: (id: string) => adminDeleteUser(id),
    successMessage: "User deleted successfully",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
  });
}
