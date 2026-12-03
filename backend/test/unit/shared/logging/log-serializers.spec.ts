import { serializeReq, serializeRes } from '@shared/logging/log-serializers';

describe('log serializers', () => {
  it('keeps only id, method, url and the client ip (no headers)', () => {
    const logged = serializeReq({
      id: 'req-1',
      method: 'POST',
      url: '/api/auth/signin',
      remoteAddress: '172.21.0.4',
      raw: { ip: '203.0.113.7' },
      headers: { cookie: 'access_token=secret', authorization: 'Bearer x' },
    } as Parameters<typeof serializeReq>[0]);

    expect(logged).toEqual({
      id: 'req-1',
      method: 'POST',
      url: '/api/auth/signin',
      ip: '203.0.113.7',
    });
    expect(JSON.stringify(logged)).not.toContain('secret');
  });

  it('falls back to the socket address when the request has no resolved ip', () => {
    expect(serializeReq({ remoteAddress: '10.0.0.1' }).ip).toBe('10.0.0.1');
  });

  it('keeps only the status code of the response', () => {
    expect(
      serializeRes({
        statusCode: 401,
        headers: { 'set-cookie': 'x' },
      } as Parameters<typeof serializeRes>[0]),
    ).toEqual({ statusCode: 401 });
  });
});
