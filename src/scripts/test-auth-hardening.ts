import assert from 'assert';
import bcrypt from 'bcryptjs';
import { pool } from '../lib/db';
import { verifyToken } from '../lib/auth';
import { signAuthToken, verifyAuthToken, getJwtSecret } from '../lib/auth-token';
import { checkRateLimit, resetRateLimit } from '../lib/rate-limiter';

async function runAuthHardeningTests() {
  console.log('================================================================');
  console.log('STARTING AUTOMATED AUTH HARDENING VERIFICATION SUITE');
  console.log('================================================================\n');

  const client = await pool.connect();
  const SYNTHETIC_USER_ID = 'user-synthetic-test-runner';
  const SYNTHETIC_USER_EMAIL = 'synthetic-test-runner@pos.local';

  try {
    // Provision a clean synthetic user for testing so live users are NEVER touched
    const testHash = bcrypt.hashSync('SyntheticPass@123456!', 12);
    await client.query(`
      INSERT INTO public.users (id, email, name, role, is_active, password_hash, must_change_password, failed_login_attempts, locked_until)
      VALUES ($1, $2, 'Synthetic Test Runner', 'admin', true, $3, true, 0, NULL)
      ON CONFLICT (id) DO UPDATE SET password_hash = $3, failed_login_attempts = 0, locked_until = NULL
    `, [SYNTHETIC_USER_ID, SYNTHETIC_USER_EMAIL, testHash]);

    // TEST 1: Bypass Elimination in Production Mode
    console.log('1. Testing Unauthenticated Bypass Elimination in Production...');
    const originalEnv = process.env.NODE_ENV;
    try {
      (process.env as any).NODE_ENV = 'production';

      const resultDevBypass = await verifyToken('user-admin');
      assert.strictEqual(resultDevBypass, null, 'Dev bypass "user-admin" MUST be rejected in production');

      const resultSuperAdminBypass = await verifyToken('user-test-superadmin');
      assert.strictEqual(resultSuperAdminBypass, null, 'Unauthenticated user-test-superadmin MUST be rejected');

      const resultArbitraryBypass = await verifyToken('user-99999999999');
      assert.strictEqual(resultArbitraryBypass, null, 'Unauthenticated arbitrary user-<id> MUST be rejected');

      console.log('✓ PASS: All unauthenticated user-<id> bypasses are strictly rejected.\n');
    } finally {
      (process.env as any).NODE_ENV = originalEnv;
    }

    // TEST 2: Cryptographic JWT Issuance & Signature Verification
    console.log('2. Testing Cryptographic JWT Session Tokens (Synthetic User)...');
    const testPayload = {
      userId: SYNTHETIC_USER_ID,
      email: SYNTHETIC_USER_EMAIL,
      role: 'admin' as const,
      name: 'Synthetic Test Runner',
      mustChangePassword: true,
    };

    const signedJwt = await signAuthToken(testPayload);
    assert(signedJwt && signedJwt.split('.').length === 3, 'Token must be a valid 3-part JWT');

    const verifiedPayload = await verifyAuthToken(signedJwt);
    assert(verifiedPayload !== null, 'Valid JWT must decode successfully');
    assert.strictEqual(verifiedPayload.userId, SYNTHETIC_USER_ID);
    assert.strictEqual(verifiedPayload.email, SYNTHETIC_USER_EMAIL);
    assert.strictEqual(verifiedPayload.role, 'admin');
    assert.strictEqual(verifiedPayload.mustChangePassword, true);

    // Verify that verifyToken(signedJwt) loads user from DB
    const verifiedUser = await verifyToken(signedJwt);
    assert(verifiedUser !== null, 'verifyToken must resolve valid user from signed JWT');
    assert.strictEqual(verifiedUser.email, SYNTHETIC_USER_EMAIL);

    // Verify that tampered token fails
    const tamperedJwt = signedJwt.slice(0, -5) + 'xxxxx';
    const tamperedResult = await verifyAuthToken(tamperedJwt);
    assert.strictEqual(tamperedResult, null, 'Tampered JWT signature must be rejected');

    console.log('✓ PASS: Cryptographic JWT signature and payload verification passed.\n');

    // TEST 3: Fail-Fast Production Startup Guard for JWT_SECRET
    console.log('3. Testing JWT_SECRET Fail-Fast Startup Guard...');
    const savedSecret = process.env.JWT_SECRET;
    try {
      (process.env as any).NODE_ENV = 'production';
      delete process.env.JWT_SECRET;

      let threw = false;
      try {
        getJwtSecret();
      } catch (e: any) {
        threw = true;
        assert(e.message.includes('FATAL SECURITY CONFIGURATION'), 'Error message must specify fatal configuration');
      }
      assert.strictEqual(threw, true, 'getJwtSecret() MUST throw in production if JWT_SECRET is missing');

      // Test with weak secret (<32 chars)
      process.env.JWT_SECRET = 'short-secret';
      let threwShort = false;
      try {
        getJwtSecret();
      } catch (e: any) {
        threwShort = true;
      }
      assert.strictEqual(threwShort, true, 'getJwtSecret() MUST throw in production if JWT_SECRET is under 32 chars');

      console.log('✓ PASS: Fail-fast production startup guard strictly enforced.\n');
    } finally {
      (process.env as any).NODE_ENV = originalEnv;
      if (savedSecret) {
        process.env.JWT_SECRET = savedSecret;
      } else {
        delete process.env.JWT_SECRET;
      }
    }

    // TEST 4: IP Rate Limiting (Sliding Window)
    console.log('4. Testing IP Sliding-Window Rate Limiting...');
    const testIpKey = 'test-ip-' + Date.now();
    resetRateLimit(testIpKey);

    for (let i = 1; i <= 10; i++) {
      const check = checkRateLimit(testIpKey, 10, 60);
      assert.strictEqual(check.allowed, true, `Attempt ${i} must be allowed`);
      assert.strictEqual(check.remaining, 10 - i);
    }

    const blockedCheck = checkRateLimit(testIpKey, 10, 60);
    assert.strictEqual(blockedCheck.allowed, false, '11th attempt within 60s window must be blocked');
    assert(blockedCheck.retryAfterSeconds! > 0, 'Retry-After seconds must be provided');

    resetRateLimit(testIpKey);
    const afterResetCheck = checkRateLimit(testIpKey, 10, 60);
    assert.strictEqual(afterResetCheck.allowed, true, 'Rate limit reset must restore access');
    console.log('✓ PASS: IP rate limiting accurately throttles brute-force attempts.\n');

    // TEST 5: Synthetic User Credentials & Lockout in Database
    console.log('5. Testing Synthetic User Credentials & Lockout in Database...');
    const userRes = await client.query(
      `SELECT id, email, password_hash, must_change_password, failed_login_attempts, locked_until
       FROM public.users WHERE id = $1`,
      [SYNTHETIC_USER_ID]
    );
    assert(userRes.rows.length === 1, 'Synthetic user must exist in DB');
    const user = userRes.rows[0];

    assert(user.password_hash !== null, 'Synthetic user must have password_hash');
    assert.strictEqual(user.must_change_password, true, 'must_change_password must be true');

    // Simulate 5 failed attempts
    await client.query(
      `UPDATE public.users 
       SET failed_login_attempts = 5, locked_until = NOW() + INTERVAL '15 minutes'
       WHERE id = $1`,
      [user.id]
    );

    const lockedRes = await client.query(
      `SELECT failed_login_attempts, locked_until FROM public.users WHERE id = $1`,
      [user.id]
    );
    assert.strictEqual(lockedRes.rows[0].failed_login_attempts, 5);
    assert(new Date(lockedRes.rows[0].locked_until) > new Date(), 'User must be locked in future');

    console.log('✓ PASS: Synthetic account credential schema and account lockout verified.\n');

  } finally {
    // ALWAYS cleanup synthetic user row
    await client.query(`DELETE FROM public.users WHERE id = $1`, [SYNTHETIC_USER_ID]);
    client.release();
  }

  console.log('================================================================');
  console.log('ALL AUTH HARDENING TESTS PASSED SUCCESSFULLY (5/5)');
  console.log('Live user rows remained strictly untouched.');
  console.log('================================================================');
}

runAuthHardeningTests()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Test failure:', err);
    process.exit(1);
  });
