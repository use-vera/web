import { authService } from "@/lib/services/auth.service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const SESSION_KEY = ["auth", "session"];

export const useSession = () =>
  useQuery({
    queryKey: SESSION_KEY,
    queryFn: () => authService.getSession(),
    staleTime: 60 * 1000,
  });

export const useRequestCode = () =>
  useMutation({
    mutationFn: authService.requestCode,
  });

export const useVerifyCode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.verifyCode,
    onSuccess: (result) => {
      if (result.status === "signed_in") {
        queryClient.setQueryData(SESSION_KEY, { user: result.user });
      }
    },
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      queryClient.setQueryData(SESSION_KEY, data);
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      /* Everything cached belonged to the signed-out person. */
      queryClient.clear();
      queryClient.setQueryData(SESSION_KEY, { user: null });
    },
  });
};
