import type { AdminRole, UserProfile } from '../types/marketplace';

export const SUPER_ADMIN_EMAIL = 'zaka.rehman20@gmail.com';

export function normalizeEmail(email?: string | null): string {
  return (email ?? '').trim().toLowerCase();
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  return normalizeEmail(email) === SUPER_ADMIN_EMAIL;
}

export function buildSuperAdminRole(
  uid: string,
  email?: string | null,
  displayName?: string | null
): AdminRole {
  return {
    uid,
    email: normalizeEmail(email) || SUPER_ADMIN_EMAIL,
    name: (displayName ?? '').trim() || 'Primary Administrator',
    role: 'super_admin',
    permissions: ['all'],
    active: true,
  };
}

export function shouldPromoteUserProfileToAdmin(
  currentRole: UserProfile['role'] | undefined,
  email?: string | null,
  emailVerified?: boolean
): boolean {
  return Boolean(emailVerified && isBootstrapAdminEmail(email) && currentRole !== 'admin');
}

export function isVerifiedAdminRecord(
  record: AdminRole | null | undefined,
  emailVerified?: boolean
): record is AdminRole {
  return Boolean(emailVerified && record && record.active === true);
}

export type AdminAccessResolution =
  | { status: 'loading' }
  | { status: 'signed_out' }
  | { status: 'authorized'; adminRole: AdminRole }
  | { status: 'needs_verification'; email: string }
  | { status: 'denied'; email: string };

export function resolveAdminAccessState(params: {
  authReady: boolean;
  hydratingAuth: boolean;
  user: { uid: string; email?: string | null; emailVerified?: boolean } | null;
  adminRole: AdminRole | null;
}): AdminAccessResolution {
  if (!params.authReady || params.hydratingAuth) {
    return { status: 'loading' };
  }
  if (!params.user) {
    return { status: 'signed_out' };
  }
  if (params.adminRole && params.adminRole.active) {
    return { status: 'authorized', adminRole: params.adminRole };
  }
  if (isBootstrapAdminEmail(params.user.email) && !params.user.emailVerified) {
    return {
      status: 'needs_verification',
      email: params.user.email || SUPER_ADMIN_EMAIL,
    };
  }
  return {
    status: 'denied',
    email: params.user.email || 'Authenticated Account',
  };
}
