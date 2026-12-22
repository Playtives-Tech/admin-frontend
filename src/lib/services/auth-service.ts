import { api } from '@/lib/api';

export type AdminLoginResponse = Readonly<{
  accessToken: string;
  user: Readonly<{
    id: string;
    name: string;
    email: string;
    emailVerified: true;
    roles: string[];
  }>;
}>;

export type AdminMfaChallenge = Readonly<{
  mfaRequired: true;
  setupRequired: boolean;
  challengeToken: string;
}>;

export function loginAdmin(
  email: string,
  password: string,
): Promise<AdminLoginResponse | AdminMfaChallenge> {
  return api<AdminLoginResponse | AdminMfaChallenge>('/v1/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function setupAdminMfa(
  challengeToken: string,
): Promise<{ secret: string; otpauthUrl: string }> {
  return api('/v1/admin/auth/mfa/setup', {
    method: 'POST',
    body: JSON.stringify({ challengeToken }),
  });
}

export function verifyAdminMfa(
  challengeToken: string,
  code: string,
): Promise<AdminLoginResponse & { recoveryCodes?: string[] }> {
  return api('/v1/admin/auth/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ challengeToken, code }),
  });
}
