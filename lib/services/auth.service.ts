import clientHttp from "@/lib/api/client-http";
import {
  type AuthResponse,
  type CodeReceipt,
  type RegisterPayload,
  type RequestCodePayload,
  type VerifyCodePayload,
  type VerifyCodeResponse,
} from "@/lib/types/auth";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const authService = {
  getSession: async (): Promise<AuthResponse> => {
    const response = await clientHttp.get<ApiEnvelope<AuthResponse>>("/auth/me");

    return response.data.data;
  },

  requestCode: async (payload: RequestCodePayload): Promise<CodeReceipt> => {
    const response = await clientHttp.post<ApiEnvelope<CodeReceipt>>("/auth/code", payload);

    return response.data.data;
  },

  verifyCode: async (payload: VerifyCodePayload): Promise<VerifyCodeResponse> => {
    const response = await clientHttp.post<ApiEnvelope<VerifyCodeResponse>>(
      "/auth/verify",
      payload,
    );

    return response.data.data;
  },

  /** Finishes a new account after its code was verified. */
  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const response = await clientHttp.post<ApiEnvelope<AuthResponse>>(
      "/auth/register",
      payload,
    );

    return response.data.data;
  },

  logout: async (): Promise<void> => {
    await clientHttp.post("/auth/logout");
  },
};
