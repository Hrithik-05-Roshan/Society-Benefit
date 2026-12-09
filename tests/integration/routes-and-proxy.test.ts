import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import {
  DELETE as notFoundDelete,
  GET as notFoundGet,
  PATCH as notFoundPatch,
  POST as notFoundPost,
  PUT as notFoundPut,
} from '@/app/api/[...notfound]/route';
import { GET as configGet } from '@/app/api/config/route';
import { POST as triagePost } from '@/app/api/triage/route';
import { GET as healthzGet } from '@/app/healthz/route';
import { buildContentSecurityPolicy, proxy } from '@/proxy';

describe('Healthz, Config, 404 Envelope, Request ID, and CSP Proxy Security', () => {
  it('serves /healthz and non-secret /api/config with Cache-Control: no-store', async () => {
    const healthRes = healthzGet();
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('cache-control')).toBe('no-store');
    expect(healthRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await healthRes.json()).toMatchObject({ status: 'ok', service: 'civicbridge' });

    const cfgRes = configGet();
    expect(cfgRes.status).toBe(200);
    expect(cfgRes.headers.get('cache-control')).toBe('no-store');
    expect(cfgRes.headers.get('x-content-type-options')).toBe('nosniff');
    const cfgBody = (await cfgRes.json()) as Record<string, unknown>;
    expect(cfgBody).not.toHaveProperty('geminiApiKey');
    expect(cfgBody.limits).toMatchObject({ maxAttachmentCount: 3, maxAttachmentMb: 4 });
  });

  it('returns canonical 404 ErrorEnvelope across HTTP methods and preserves valid X-Request-Id', async () => {
    const validId = 'req-trace-9988';
    const invalidId = 'bad request id with spaces!';

    const getRes = notFoundGet(new Request('http://localhost/api/missing', { headers: { 'x-request-id': validId } }));
    expect(getRes.status).toBe(404);
    expect(getRes.headers.get('x-request-id')).toBe(validId);
    expect(getRes.headers.get('cache-control')).toBe('no-store');
    expect(await getRes.json()).toMatchObject({ error: { code: 'NOT_FOUND', requestId: validId } });

    for (const handler of [notFoundPost, notFoundPut, notFoundPatch, notFoundDelete]) {
      const res = handler(new Request('http://localhost/api/missing', { headers: { 'x-request-id': invalidId } }));
      expect(res.status).toBe(404);
      expect(res.headers.get('x-request-id')).not.toBe(invalidId);
    }
  });

  it('rejects strict unknown properties on /api/triage with validation details and echoes X-Request-Id', async () => {
    vi.stubEnv('APP_TEST_FIXTURE_MODE', 'true');
    const res = await triagePost(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-request-id': 'req-client-check-1',
        },
        body: JSON.stringify({
          rawText: 'Patient dizzy',
          unexpectedExtraField: 'forbidden',
        }),
      }),
    );
    expect(res.status).toBe(400);
    expect(res.headers.get('x-request-id')).toBe('req-client-check-1');
    const body = (await res.json()) as {
      error: { code: string; details?: ReadonlyArray<{ path: string; message: string }> };
    };
    expect(body.error.code).toBe('INVALID_INPUT');
    expect(Array.isArray(body.error.details)).toBe(true);

    const rootBodyRes = await triagePost(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '  , 127.0.0.1',
        },
        body: JSON.stringify({}),
      }),
    );
    expect(rootBodyRes.status).toBe(400);
    const rootErr = (await rootBodyRes.json()) as { error: { details?: ReadonlyArray<{ path: string }> } };
    expect(rootErr.error.details?.[0]?.path).toBe('body');

    const fieldTypeRes = await triagePost(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rawText: 12345 }),
      }),
    );
    expect(fieldTypeRes.status).toBe(400);
    const fieldErr = (await fieldTypeRes.json()) as { error: { details?: ReadonlyArray<{ path: string }> } };
    expect(fieldErr.error.details?.[0]?.path).toBe('rawText');

    const noCtRes = await triagePost(new Request('http://localhost/api/triage', { method: 'POST' }));
    expect(noCtRes.status).toBe(415);

    const hugeClReq = new Request('http://localhost/api/triage', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': String(99_999_999) },
      body: '{}',
    });
    const hugeClRes = await triagePost(hugeClReq);
    expect(hugeClRes.status).toBe(413);

    const crossSiteFetchRes = await triagePost(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' },
        body: '{}',
      }),
    );
    expect(crossSiteFetchRes.status).toBe(403);

    const crossRefererRes = await triagePost(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        headers: { 'content-type': 'application/json', referer: 'https://evil.example.org/pwn' },
        body: '{}',
      }),
    );
    expect(crossRefererRes.status).toBe(403);

    const invalidRefererRes = await triagePost(
      new Request('http://localhost/api/triage', {
        method: 'POST',
        headers: { 'content-type': 'application/json', referer: 'not-a-valid-url' },
        body: '{}',
      }),
    );
    expect(invalidRefererRes.status).toBe(403);

    const streamlessOversized = {
      body: null,
      headers: new Headers({ 'content-type': 'application/json', host: 'localhost:3000' }),
      text: () => Promise.resolve('a'.repeat(19 * 1024 * 1024)),
      signal: new AbortController().signal,
      method: 'POST',
    } as unknown as Request;
    const hugeBodyRes = await triagePost(streamlessOversized);
    expect(hugeBodyRes.status).toBe(413);
    vi.unstubAllEnvs();
  });

  it('generates nonced strict production CSP without unsafe-inline and keeps _headers in parity', () => {
    const prodHttpCsp = buildContentSecurityPolicy({ nonce: 'abc123', isDev: false, isHttps: false });
    expect(prodHttpCsp).not.toContain('unsafe-inline');
    expect(prodHttpCsp).toContain("'nonce-abc123'");
    expect(prodHttpCsp).toContain("object-src 'none'");
    expect(prodHttpCsp).toContain("worker-src 'self'");
    expect(prodHttpCsp).toContain("media-src 'self' blob:");
    expect(prodHttpCsp).toContain("frame-ancestors 'none'");
    expect(prodHttpCsp).not.toContain('upgrade-insecure-requests');

    const prodHttpsCsp = buildContentSecurityPolicy({ nonce: 'xyz999', isDev: false, isHttps: true });
    expect(prodHttpsCsp).toContain('upgrade-insecure-requests');

    const devCsp = buildContentSecurityPolicy({ nonce: 'dev1', isDev: true, isHttps: false });
    expect(devCsp).toContain("'unsafe-eval'");

    const proxyRes = proxy(new NextRequest('http://localhost:3000/app'));
    expect(proxyRes.headers.get('content-security-policy')).toContain("default-src 'self'");

    const headersFile = fs.readFileSync(path.resolve(process.cwd(), 'public/_headers'), 'utf8');
    expect(headersFile).toContain('X-Content-Type-Options: nosniff');
    expect(headersFile).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(headersFile).toContain('Cross-Origin-Resource-Policy: same-origin');
    expect(headersFile).toContain('Cache-Control: public, max-age=31536000, immutable');
  });
});
