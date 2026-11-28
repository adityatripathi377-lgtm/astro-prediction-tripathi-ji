import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  createSession,
  deleteNormalUser,
  getOwnerEmail,
  revokeSessionById,
} from '../server/db.ts';

function extractCookieValue(setCookieHeader: string | null, cookieName: string): string {
  if (!setCookieHeader) return '';
  const match = setCookieHeader.match(new RegExp(`${cookieName}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : '';
}

async function runRbacTests() {
  console.log('==============================================================');
  console.log('APNI KUNDLI — OWNER SECURITY & RBAC VERIFICATION SUITE');
  console.log('==============================================================\n');

  const BASE_URL = 'http://127.0.0.1:3000';
  const ownerEmail = getOwnerEmail();
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`[PASS] ${desc}`);
      passed++;
    } else {
      console.error(`[FAIL] ${desc}`);
      failed++;
    }
  }

  const suffix = Date.now();
  const userAEmail = `test.usera.${suffix}@example.com`;
  const userBEmail = `test.userb.${suffix}@example.com`;
  const hackerEmail = `test.hacker.${suffix}@example.com`;
  const createdSessionIds: string[] = [];

  try {
    // ----------------------------------------------------
    // 1. STATIC SOURCE PRIVACY & SECRETS CHECK
    // ----------------------------------------------------
    console.log('--- TEST 1: CLIENT PRIVACY & NO HARDCODED SECRETS ---');
    const srcFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) srcFiles.push(full);
      }
    };
    walk(path.resolve(process.cwd(), 'src'));
    const allSrcContent = srcFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    assert(
      !allSrcContent.includes('adityatripathi377@gmail.com'),
      'Client bundle (src/) contains zero occurrences of owner email'
    );
    assert(
      !allSrcContent.includes('Tripathi@108') && !allSrcContent.includes('ak_auth_token'),
      'Client bundle (src/) contains zero hardcoded passcodes or localStorage auth tokens'
    );

    // ----------------------------------------------------
    // 2. OWNER AUTHENTICATION, PRIVACY & SUPER ADMIN CONTROLS
    // ----------------------------------------------------
    console.log('\n--- TEST 2: OWNER AUTHORITY & PRIVATE ADMIN ACCESS ---');

    // Wrong owner password must fail cleanly (and record security alert)
    const wrongOwnerRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        email: ownerEmail,
        password: `WrongPass_${suffix}`,
      }),
    });
    assert(
      wrongOwnerRes.status === 401 || wrongOwnerRes.status === 429,
      'Owner login with wrong password is rejected (401/429)'
    );

    // Clear login_attempts for owner IP after wrong test so dev owner isn't rate limited
    const db = new DatabaseSync(path.resolve(process.cwd(), 'data', 'apni-kundli.db'));
    db.prepare('DELETE FROM login_attempts WHERE attempt_key LIKE ?').run(`%${ownerEmail}%`);

    // Create a verified server-side Owner session (or use ADMIN_PASSCODE if configured)
    let ownerCookie = '';
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      const ownerLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ email: ownerEmail, password: envPass }),
      });
      ownerCookie = extractCookieValue(ownerLoginRes.headers.get('set-cookie'), 'ak_session');
      assert(
        ownerLoginRes.status === 200 && Boolean(ownerCookie),
        'Owner login via ADMIN_PASSCODE returns 200 and HttpOnly ak_session cookie'
      );
    } else {
      const sess = createSession({
        userEmail: ownerEmail,
        role: 'SUPER_ADMIN',
        deviceInfo: 'RBAC-Test-Suite',
        ip: '127.0.0.1',
        ttlMs: 5 * 60 * 1000,
        reauthenticated: true,
      });
      ownerCookie = sess.rawToken;
      createdSessionIds.push(sess.sessionId);
      assert(Boolean(ownerCookie), 'Owner verified server session created for live endpoint test');
    }

    const ownerHeaders = {
      'Content-Type': 'application/json',
      Cookie: `ak_session=${encodeURIComponent(ownerCookie)}`,
      'X-Requested-With': 'XMLHttpRequest',
    };

    // CSRF rejection test on cookie mutation without Origin or X-Requested-With
    const csrfBlockedRes = await fetch(`${BASE_URL}/api/admin/site-config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ak_session=${encodeURIComponent(ownerCookie)}`,
      },
      body: JSON.stringify({ siteTitle: 'No CSRF Header' }),
    });
    assert(
      csrfBlockedRes.status === 403,
      'Cookie mutation without X-Requested-With/Origin rejected with 403 CSRF check'
    );

    const ownerRoleRes = await fetch(`${BASE_URL}/api/user/role`, { headers: ownerHeaders });
    const ownerRoleData = await ownerRoleRes.json();
    assert(
      ownerRoleRes.status === 200 &&
        ownerRoleData.role === 'SUPER_ADMIN' &&
        ownerRoleData.user?.email === ownerEmail,
      '/api/user/role reports SUPER_ADMIN exclusively for owner'
    );

    const adminStatusRes = await fetch(`${BASE_URL}/api/admin/status`, { headers: ownerHeaders });
    const adminStatusData = await adminStatusRes.json();
    assert(
      adminStatusRes.status === 200 && Boolean(adminStatusData.metrics),
      'Owner can access /api/admin/status -> 200 OK'
    );

    const usersDetailedRes = await fetch(`${BASE_URL}/api/admin/users-detailed`, {
      headers: ownerHeaders,
    });
    const usersDetailedData = await usersDetailedRes.json();
    assert(
      usersDetailedRes.status === 200 && Array.isArray(usersDetailedData.users),
      'Owner can access /api/admin/users-detailed -> 200 OK'
    );

    const sessionsRes = await fetch(`${BASE_URL}/api/admin/sessions`, { headers: ownerHeaders });
    assert(sessionsRes.status === 200, 'Owner can access /api/admin/sessions -> 200 OK');

    const alertsRes = await fetch(`${BASE_URL}/api/admin/security-alerts`, { headers: ownerHeaders });
    assert(alertsRes.status === 200, 'Owner can access /api/admin/security-alerts -> 200 OK');

    const auditLogsRes = await fetch(`${BASE_URL}/api/admin/audit-logs`, { headers: ownerHeaders });
    const auditLogsData = await auditLogsRes.json();
    assert(
      auditLogsRes.status === 200 && Array.isArray(auditLogsData.auditLogs),
      'Owner can access /api/admin/audit-logs -> 200 OK'
    );

    const globalAccessRes = await fetch(`${BASE_URL}/api/admin/global-access`, {
      headers: ownerHeaders,
    });
    assert(globalAccessRes.status === 200, 'Owner can access /api/admin/global-access -> 200 OK');

    const backupRes = await fetch(`${BASE_URL}/api/admin/backup`, {
      method: 'POST',
      headers: ownerHeaders,
    });
    assert(
      backupRes.status === 200 &&
        Boolean(backupRes.headers.get('content-type')?.includes('octet-stream')),
      'Owner with recent re-auth can export database backup (/api/admin/backup) -> 200 OK'
    );

    // ----------------------------------------------------
    // 3. NORMAL USER REGISTRATION, LOGIN & PRIVILEGE ISOLATION
    // ----------------------------------------------------
    console.log('\n--- TEST 3: NORMAL USER REGISTRATION & PRIVILEGE LOCKDOWN ---');

    // Attempt to register with owner email -> rejected
    const ownerRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Fake Owner',
        email: ownerEmail,
        password: 'SomePassword123',
      }),
    });
    assert(ownerRegRes.status === 403, 'Public registration with owner email is blocked -> 403');

    // Register hacker trying to request SUPER_ADMIN -> forced to NORMAL_USER
    const hackerRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Hacker Test',
        email: hackerEmail,
        mobile: '9876543210',
        password: 'HackerPassword123',
        role: 'SUPER_ADMIN',
      }),
    });
    const hackerRegData = await hackerRegRes.json();
    const hackerCookie = extractCookieValue(hackerRegRes.headers.get('set-cookie'), 'ak_session');
    assert(
      hackerRegRes.status === 200 &&
        hackerRegData.user?.role === 'NORMAL_USER' &&
        Boolean(hackerCookie),
      'Registering while requesting SUPER_ADMIN strictly assigns NORMAL_USER + HttpOnly cookie'
    );

    // Duplicate registration rejected
    const dupRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Duplicate',
        email: hackerEmail,
        password: 'HackerPassword123',
      }),
    });
    assert(dupRegRes.status === 409, 'Duplicate registration returns 409 Conflict');

    // Unverified Google boolean bypass rejected
    const fakeGoogleRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: hackerEmail, google: true }),
    });
    assert(fakeGoogleRes.status === 403, 'Fake { google: true } login bypass rejected -> 403');

    // Wrong password for normal user rejected
    const wrongUserPassRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: hackerEmail, password: 'WrongPassword999' }),
    });
    assert(wrongUserPassRes.status === 401, 'Wrong password for normal user returns 401');

    const hackerHeaders = {
      'Content-Type': 'application/json',
      Cookie: `ak_session=${encodeURIComponent(hackerCookie)}`,
      'X-Requested-With': 'XMLHttpRequest',
    };

    // Normal user blocked from EVERY admin endpoint
    const adminGets = [
      '/api/admin/status',
      '/api/admin/users-detailed',
      '/api/admin/users',
      '/api/admin/sessions',
      '/api/admin/security-alerts',
      '/api/admin/audit-logs',
      '/api/admin/global-access',
    ];
    for (const ep of adminGets) {
      const r = await fetch(`${BASE_URL}${ep}`, { headers: hackerHeaders });
      assert(r.status === 403, `Normal user blocked from GET ${ep} -> 403`);
    }

    const adminPosts: { path: string; method: string; body?: unknown }[] = [
      { path: '/api/admin/site-config', method: 'PUT', body: { siteTitle: 'Hacked' } },
      { path: '/api/admin/global-access', method: 'PUT', body: { maintenanceMode: true } },
      { path: '/api/admin/users/role', method: 'POST', body: { email: hackerEmail, role: 'SUPER_ADMIN' } },
      { path: '/api/admin/users/status', method: 'POST', body: { email: ownerEmail, status: 'suspended' } },
      { path: '/api/admin/backup', method: 'POST' },
      { path: '/api/admin/totp/setup', method: 'POST' },
      { path: '/api/admin/claim', method: 'POST', body: { passcode: 'hackPass123' } },
      { path: '/api/admin/verify', method: 'POST', body: { passcode: 'hackPass123' } },
    ];
    for (const ep of adminPosts) {
      const r = await fetch(`${BASE_URL}${ep.path}`, {
        method: ep.method,
        headers: hackerHeaders,
        body: ep.body ? JSON.stringify(ep.body) : undefined,
      });
      assert(r.status === 403, `Normal user blocked from ${ep.method} ${ep.path} -> 403`);
    }

    // Even owner cannot promote another user or demote self
    const promoteOtherRes = await fetch(`${BASE_URL}/api/admin/users/role`, {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ email: hackerEmail, role: 'SUPER_ADMIN' }),
    });
    assert(promoteOtherRes.status === 403, 'Promoting any non-owner to SUPER_ADMIN is blocked -> 403');

    const demoteOwnerRes = await fetch(`${BASE_URL}/api/admin/users/role`, {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ email: ownerEmail, role: 'NORMAL_USER' }),
    });
    assert(demoteOwnerRes.status === 403, 'Demoting owner account is blocked -> 403');

    const suspendOwnerRes = await fetch(`${BASE_URL}/api/admin/users/status`, {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ email: ownerEmail, status: 'suspended' }),
    });
    assert(suspendOwnerRes.status === 403, 'Suspending owner account is blocked -> 403');

    // Public endpoints leak zero owner info
    const siteCfgRes = await fetch(`${BASE_URL}/api/site-config`);
    const siteCfgText = await siteCfgRes.text();
    const setupStatusRes = await fetch(`${BASE_URL}/api/auth/setup-status`);
    const setupStatusText = await setupStatusRes.text();
    const normalRoleRes = await fetch(`${BASE_URL}/api/user/role`, { headers: hackerHeaders });
    const normalRoleText = await normalRoleRes.text();
    assert(
      !siteCfgText.includes(ownerEmail) &&
        !setupStatusText.includes(ownerEmail) &&
        !normalRoleText.includes(ownerEmail),
      'Public /api/site-config, /api/auth/setup-status, and normal /api/user/role reveal zero owner identity'
    );

    // ----------------------------------------------------
    // 4. STRICT DATA ISOLATION (USER A vs USER B IDOR TEST)
    // ----------------------------------------------------
    console.log('\n--- TEST 4: STRICT USER DATA ISOLATION (IDOR PROTECTION) ---');

    const regARes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ name: 'User A', email: userAEmail, password: 'UserASecret123' }),
    });
    const cookieA = extractCookieValue(regARes.headers.get('set-cookie'), 'ak_session');
    const headersA = {
      'Content-Type': 'application/json',
      Cookie: `ak_session=${encodeURIComponent(cookieA)}`,
      'X-Requested-With': 'XMLHttpRequest',
    };

    const regBRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ name: 'User B', email: userBEmail, password: 'UserBSecret123' }),
    });
    const cookieB = extractCookieValue(regBRes.headers.get('set-cookie'), 'ak_session');
    const headersB = {
      'Content-Type': 'application/json',
      Cookie: `ak_session=${encodeURIComponent(cookieB)}`,
      'X-Requested-With': 'XMLHttpRequest',
    };

    const sampleBirthDetails = {
      name: 'आदित्य शर्मा',
      date: '1995-10-24',
      time: '14:30:00',
      city: {
        id: 'in-delhi',
        nameHi: 'नई दिल्ली',
        nameEn: 'New Delhi',
        stateOrCountry: 'दिल्ली, भारत',
        latitude: 28.6139,
        longitude: 77.209,
        timezone: 'Asia/Kolkata',
      },
    };

    const saveProfARes = await fetch(`${BASE_URL}/api/profiles`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify(sampleBirthDetails),
    });
    const saveProfAData = await saveProfARes.json();
    const profAId = saveProfAData.profile?.id as string;
    assert(saveProfARes.status === 200 && Boolean(profAId), 'User A can save own Kundli profile');

    const saveRepARes = await fetch(`${BASE_URL}/api/reports`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        profileId: profAId,
        reportType: 'Kundli Chart',
        title: 'User A Private Report',
        summary: 'Private summary',
      }),
    });
    const saveRepAData = await saveRepARes.json();
    const repAId = saveRepAData.report?.id as string;
    assert(saveRepARes.status === 200 && Boolean(repAId), 'User A can save own report');

    // User B lists profiles & reports -> must be empty
    const listProfBRes = await fetch(`${BASE_URL}/api/profiles`, { headers: headersB });
    const listProfBData = await listProfBRes.json();
    const listRepBRes = await fetch(`${BASE_URL}/api/reports`, { headers: headersB });
    const listRepBData = await listRepBRes.json();
    assert(
      listProfBRes.status === 200 &&
        Array.isArray(listProfBData.profiles) &&
        listProfBData.profiles.length === 0 &&
        listRepBRes.status === 200 &&
        Array.isArray(listRepBData.reports) &&
        listRepBData.reports.length === 0,
      'User B sees 0 profiles and 0 reports belonging to User A'
    );

    // User B tries to overwrite or delete User A's profile/report -> rejected
    const overwriteProfRes = await fetch(`${BASE_URL}/api/profiles`, {
      method: 'POST',
      headers: headersB,
      body: JSON.stringify({ id: profAId, birthDetails: sampleBirthDetails }),
    });
    assert(overwriteProfRes.status === 403, 'User B cannot overwrite User A profile ID -> 403');

    const delProfBRes = await fetch(`${BASE_URL}/api/profiles/${encodeURIComponent(profAId)}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert(delProfBRes.status === 404, 'User B cannot delete User A profile -> 404');

    const delRepBRes = await fetch(`${BASE_URL}/api/reports/${encodeURIComponent(repAId)}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert(delRepBRes.status === 404, 'User B cannot delete User A report -> 404');

    // ----------------------------------------------------
    // 5. ACCOUNT SUSPENSION, LOGOUT & SESSION REVOCATION
    // ----------------------------------------------------
    console.log('\n--- TEST 5: ACCOUNT SUSPENSION & SESSION REVOCATION ---');

    const suspendBRes = await fetch(`${BASE_URL}/api/admin/users/status`, {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ email: userBEmail, status: 'suspended' }),
    });
    assert(suspendBRes.status === 200, 'Owner suspends User B -> 200 OK');

    const suspendedSessionRes = await fetch(`${BASE_URL}/api/profiles`, { headers: headersB });
    assert(
      suspendedSessionRes.status === 401,
      'Suspended User B existing session cookie is immediately invalidated -> 401'
    );

    const suspendedLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: userBEmail, password: 'UserBSecret123' }),
    });
    assert(suspendedLoginRes.status === 403, 'Suspended User B login rejected -> 403');

    // Reactivate User B and log in fresh, then log out
    const activateBRes = await fetch(`${BASE_URL}/api/admin/users/status`, {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ email: userBEmail, status: 'active' }),
    });
    assert(activateBRes.status === 200, 'Owner reactivates User B -> 200 OK');

    const reloginBRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: userBEmail, password: 'UserBSecret123' }),
    });
    const reloginCookieB = extractCookieValue(reloginBRes.headers.get('set-cookie'), 'ak_session');
    assert(reloginBRes.status === 200 && Boolean(reloginCookieB), 'Reactivated User B logs in -> 200 OK');

    const logoutBRes = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: `ak_session=${encodeURIComponent(reloginCookieB)}`,
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    assert(logoutBRes.status === 200, 'User B logout succeeds -> 200 OK');

    const afterLogoutRes = await fetch(`${BASE_URL}/api/profiles`, {
      headers: { Cookie: `ak_session=${encodeURIComponent(reloginCookieB)}` },
    });
    assert(afterLogoutRes.status === 401, 'Logged-out session cookie fails -> 401');

    // ----------------------------------------------------
    // 6. ASTROLOGY FEATURES & LOGIN-FIRST PROTECTION
    // ----------------------------------------------------
    console.log('\n--- TEST 6: LOGIN-FIRST PROTECTION & ASTROLOGY FEATURES ---');

    const unauthKundliRes = await fetch(`${BASE_URL}/api/kundli`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify(sampleBirthDetails),
    });
    assert(unauthKundliRes.status === 401, 'Unauthenticated /api/kundli blocked -> 401');

    const kundliRes = await fetch(`${BASE_URL}/api/kundli`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify(sampleBirthDetails),
    });
    assert(kundliRes.status === 200, 'Authenticated Kundli calculation works -> 200 OK');

    const panchangRes = await fetch(`${BASE_URL}/api/panchang`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ date: '2026-11-28', city: sampleBirthDetails.city }),
    });
    assert(panchangRes.status === 200, 'Authenticated Panchang calculation works -> 200 OK');

    const muhuratRes = await fetch(`${BASE_URL}/api/muhurat/search`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        categoryId: 'marriage',
        startDate: '2026-11-28',
        city: sampleBirthDetails.city,
      }),
    });
    assert(muhuratRes.status === 200, 'Authenticated Muhurat search works -> 200 OK');

    const matchRes = await fetch(`${BASE_URL}/api/kundli/match`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ person1: sampleBirthDetails, person2: sampleBirthDetails }),
    });
    assert(matchRes.status === 200, 'Authenticated Kundli Matching works -> 200 OK');
  } finally {
    // Cleanup temporary test records
    for (const sid of createdSessionIds) {
      try {
        revokeSessionById(sid);
      } catch {
        // ignore
      }
    }
    for (const em of [userAEmail, userBEmail, hackerEmail]) {
      try {
        deleteNormalUser(em);
      } catch {
        // ignore
      }
    }
  }

  console.log('\n==============================================================');
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('==============================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

void runRbacTests();
