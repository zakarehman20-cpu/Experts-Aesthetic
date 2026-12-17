import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSuperAdminRole,
  isBootstrapAdminEmail,
  isVerifiedAdminRecord,
  resolveAdminAccessState,
  shouldPromoteUserProfileToAdmin,
  SUPER_ADMIN_EMAIL,
} from './adminAccess';

test('recognizes owner email case-insensitively and ignores whitespace', () => {
  assert.equal(isBootstrapAdminEmail('zaka.rehman20@gmail.com'), true);
  assert.equal(isBootstrapAdminEmail(' Zaka.Rehman20@GMAIL.com '), true);
  assert.equal(isBootstrapAdminEmail('customer@example.com'), false);
  assert.equal(isBootstrapAdminEmail(null), false);
});

test('builds super_admin record for primary owner', () => {
  const role = buildSuperAdminRole('uid_owner', 'Zaka.Rehman20@gmail.com', 'Zaka Rehman');
  assert.equal(role.uid, 'uid_owner');
  assert.equal(role.email, SUPER_ADMIN_EMAIL);
  assert.equal(role.role, 'super_admin');
  assert.deepEqual(role.permissions, ['all']);
  assert.equal(role.active, true);
});

test('only promotes user profile role to admin for verified owner email', () => {
  assert.equal(shouldPromoteUserProfileToAdmin('customer', SUPER_ADMIN_EMAIL, true), true);
  assert.equal(shouldPromoteUserProfileToAdmin('admin', SUPER_ADMIN_EMAIL, true), false);
  assert.equal(shouldPromoteUserProfileToAdmin('customer', SUPER_ADMIN_EMAIL, false), false);
  assert.equal(shouldPromoteUserProfileToAdmin('customer', 'buyer@example.com', true), false);
});

test('verifies stored admin records require active=true and verified email', () => {
  const activeRole = buildSuperAdminRole('uid_1', 'staff@clinic.pk', 'Manager');
  assert.equal(isVerifiedAdminRecord(activeRole, true), true);
  assert.equal(isVerifiedAdminRecord(activeRole, false), false);
  assert.equal(isVerifiedAdminRecord({ ...activeRole, active: false }, true), false);
  assert.equal(isVerifiedAdminRecord(null, true), false);
});

test('resolves admin access states accurately without misclassifying loading or unverified owner', () => {
  assert.equal(
    resolveAdminAccessState({ authReady: false, hydratingAuth: false, user: null, adminRole: null }).status,
    'loading'
  );
  assert.equal(
    resolveAdminAccessState({
      authReady: true,
      hydratingAuth: true,
      user: { uid: 'u1', email: SUPER_ADMIN_EMAIL, emailVerified: true },
      adminRole: null,
    }).status,
    'loading'
  );
  assert.equal(
    resolveAdminAccessState({ authReady: true, hydratingAuth: false, user: null, adminRole: null }).status,
    'signed_out'
  );

  const unverifiedOwner = resolveAdminAccessState({
    authReady: true,
    hydratingAuth: false,
    user: { uid: 'u1', email: SUPER_ADMIN_EMAIL, emailVerified: false },
    adminRole: null,
  });
  assert.equal(unverifiedOwner.status, 'needs_verification');

  const normalCustomer = resolveAdminAccessState({
    authReady: true,
    hydratingAuth: false,
    user: { uid: 'c1', email: 'customer@example.com', emailVerified: true },
    adminRole: null,
  });
  assert.equal(normalCustomer.status, 'denied');

  const verifiedOwner = resolveAdminAccessState({
    authReady: true,
    hydratingAuth: false,
    user: { uid: 'u1', email: SUPER_ADMIN_EMAIL, emailVerified: true },
    adminRole: buildSuperAdminRole('u1', SUPER_ADMIN_EMAIL, 'Owner'),
  });
  assert.equal(verifiedOwner.status, 'authorized');
});
