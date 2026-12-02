export type AuthMode = 'signin' | 'signup';

export const modeFromPath = (pathname: string): AuthMode =>
  pathname.startsWith('/signup') ? 'signup' : 'signin';
