import type { AuthResponse, User } from '@core/models';

export const DEVELOPMENT_USER: User = {
  id: 0,
  email: 'local.dev@openbookspot.example',
  name: 'Local developer',
  role: 'admin',
  is_active: true,
  email_verified: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

export const DEVELOPMENT_AUTH_RESPONSE: AuthResponse = {
  access_token: 'local-development-bypass',
  token_type: 'bearer',
  user: DEVELOPMENT_USER,
};
