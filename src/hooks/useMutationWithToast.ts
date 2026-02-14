"use client";

import {
  useMutation,
  type UseMutationOptions,
  type MutationFunction,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { isRetryableError, getErrorMessage } from "@/utils/api/errorHandling";

const RETRY_MESSAGE = "Connection lost. Please try again.";

export interface UseMutationWithToastOptions<
  TData,
  TError,
  TVariables,
  TContext,
> extends Omit<
    UseMutationOptions<TData, TError, TVariables, TContext>,
    "onSuccess" | "onError"
  > {
  mutationFn: MutationFunction<TData, TVariables>;
  successMessage: string;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (error: TError, variables?: TVariables, context?: TContext) => void;
  getErrorMessage?: (error: TError) => string;
}

export function useMutationWithToast<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown,
>(
  options: UseMutationWithToastOptions<TData, TError, TVariables, TContext>
) {
  const {
    mutationFn,
    successMessage,
    onSuccess: userOnSuccess,
    onError: userOnError,
    getErrorMessage: customGetErrorMessage,
    ...rest
  } = options;

  return useMutation<TData, TError, TVariables, TContext>({
    ...rest,
    mutationFn,
    onSuccess: (data, variables, context) => {
      toast.success(successMessage);
      userOnSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      const message =
        customGetErrorMessage?.(error) ??
        (isRetryableError(error) ? RETRY_MESSAGE : getErrorMessage(error));
      toast.error(message);
      userOnError?.(error, variables, context);
    },
  });
}
