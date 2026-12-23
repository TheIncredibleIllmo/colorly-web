import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorEnvelope, reportServerError } from './server-telemetry';

const request = { path: '/en/explore?q=someone@example.com', method: 'GET' };

describe('server telemetry', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('describes the error without the query string', () => {
    const envelope = errorEnvelope('key', Object.assign(new TypeError('broken'), { digest: 'd1' }), request, new Date('2026-12-23T00:00:00Z'));

    expect(envelope.tags['ai.operation.name']).toBe('GET /en/explore');
    expect(envelope.data.baseData.exceptions[0]).toMatchObject({ typeName: 'TypeError', message: 'broken' });
    expect(envelope.data.baseData.properties).toEqual({ digest: 'd1' });
    expect(JSON.stringify(envelope)).not.toContain('someone@example.com');
  });

  it('sends to the endpoint of the connection string, and sends nothing without one', async () => {
    const send = vi.fn(async () => new Response());
    vi.stubGlobal('fetch', send);

    vi.stubEnv('APPLICATIONINSIGHTS_CONNECTION_STRING', '');
    await reportServerError(new Error('a'), request);
    expect(send).not.toHaveBeenCalled();

    vi.stubEnv('APPLICATIONINSIGHTS_CONNECTION_STRING', 'InstrumentationKey=abc;IngestionEndpoint=https://region.example/');
    await reportServerError(new Error('a'), request);
    expect(String((send.mock.calls[0] as unknown[])[0])).toBe('https://region.example/v2.1/track');
  });

  it('does not throw when the report cannot be sent', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    vi.stubEnv('APPLICATIONINSIGHTS_CONNECTION_STRING', 'InstrumentationKey=abc;IngestionEndpoint=https://region.example/');
    await expect(reportServerError(new Error('a'), request)).resolves.toBeUndefined();
  });
});
