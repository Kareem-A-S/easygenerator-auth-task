import { http } from '@/shared/api/http';
import type {
  AuthResponse,
  SignInInput,
  SignUpInput,
  User,
} from '@/shared/auth/types';

/** Thin, typed wrappers over the auth endpoints. The cookie is handled by the browser. */
export const authApi = {
  async signUp(input: SignUpInput): Promise<User> {
    const { data } = await http.post<AuthResponse>('/auth/signup', input);
    return data.user;
  },

  async signIn(input: SignInInput): Promise<User> {
    const { data } = await http.post<AuthResponse>('/auth/signin', input);
    return data.user;
  },

  async signOut(): Promise<void> {
    // Explicit empty JSON body: some HTTP stacks default body-less POSTs to form encoding.
    await http.post('/auth/logout', {});
  },

  async me(): Promise<User> {
    const { data } = await http.get<User>('/users/me');
    return data;
  },
};
