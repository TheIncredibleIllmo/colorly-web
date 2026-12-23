import { afterEach, describe, expect, it, vi } from 'vitest';

const loadAppInsights = vi.fn();
const addTelemetryInitializer = vi.fn();
const trackPageViewSpy = vi.fn();
const ctorArgs: unknown[] = [];

vi.mock('@microsoft/applicationinsights-web', () => ({
  DistributedTracingModes: { W3C: 2 },
  ApplicationInsights: class {
    constructor(opts: unknown) {
      ctorArgs.push(opts);
    }
    loadAppInsights = loadAppInsights;
    addTelemetryInitializer = addTelemetryInitializer;
    trackPageView = trackPageViewSpy;
    trackException = vi.fn();
  },
}));

import { initTelemetry, resetTelemetryForTest, trackPageView } from './telemetry';

describe('telemetry', () => {
  afterEach(() => {
    resetTelemetryForTest();
    ctorArgs.length = 0;
    vi.clearAllMocks();
  });

  it('stays off when connectionString is empty or missing', () => {
    expect(initTelemetry(null)).toBeNull();
    expect(initTelemetry('')).toBeNull();
    expect(initTelemetry('   ')).toBeNull();
    expect(loadAppInsights).not.toHaveBeenCalled();
  });

  it('initializes Application Insights with W3C CORS correlation and colorly-web cloud role', () => {
    const ai = initTelemetry('InstrumentationKey=00000000-0000-0000-0000-000000000000', {
      version: '0.1.99',
      apiUrl: 'https://api-dev.colorly.dev',
    });

    expect(ai).not.toBeNull();
    expect(loadAppInsights).toHaveBeenCalledTimes(1);
    expect(ctorArgs[0]).toMatchObject({
      config: {
        enableCorsCorrelation: true,
        distributedTracingMode: 2,
        correlationHeaderDomains: ['api-dev.colorly.dev'],
      },
    });

    const initializer = addTelemetryInitializer.mock.calls[0]?.[0] as (item: { tags?: Record<string, string> }) => void;
    const item: { tags?: Record<string, string> } = {};
    initializer(item);
    expect(item.tags).toEqual({ 'ai.cloud.role': 'colorly-web', 'ai.application.ver': '0.1.99' });

    trackPageView('/en/explore');
    expect(trackPageViewSpy).toHaveBeenCalledWith({ uri: '/en/explore' });
  });
});
