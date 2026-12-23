"use client";

import { AuthModalProvider } from "@/components/auth/auth-modal-provider";
import SmoothScrollProvider from "@/components/smooth-scroll-provider";
import { Toaster } from "@/components/ui/sonner";
import clientHttp from "@/lib/api/client-http";
import { SESSION_KEY } from "@/lib/hooks/use-auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useState } from "react";

const Providers = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  /* A refused request means the sign-in may be over. Asking who's signed in
     settles it: if nobody is, every dashboard swaps itself for its sign-in page. */
  useEffect(() => {
    const id = clientHttp.interceptors.response.use(undefined, (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        void queryClient.invalidateQueries({ queryKey: SESSION_KEY });
      }
      return Promise.reject(error);
    });
    return () => clientHttp.interceptors.response.eject(id);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <SmoothScrollProvider>
        <AuthModalProvider>{children}</AuthModalProvider>
      </SmoothScrollProvider>
      <Toaster />
    </QueryClientProvider>
  );
};

export default Providers;
