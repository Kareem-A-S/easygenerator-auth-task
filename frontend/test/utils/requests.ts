import { onTestFinished } from 'vitest';
import { server } from '../mocks/server';

/** Records "METHOD /path" for every request the app sends during the current test. */
export function recordRequests(): string[] {
  const log: string[] = [];
  const listener = (event: { request: Request }) => {
    const url = new URL(event.request.url);
    log.push(`${event.request.method} ${url.pathname}`);
  };
  server.events.on('request:start', listener);
  onTestFinished(() => server.events.removeListener('request:start', listener));
  return log;
}
