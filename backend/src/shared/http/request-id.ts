import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { NextFunction } from 'express';

export const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_REQUEST_ID = /^[\w-]{1,64}$/;

type RequestWithId = IncomingMessage & { id?: string };

/**
 * One request id per request, assigned before anything else runs (even body parsing),
 * so every response — including parse errors — can be correlated with the logs.
 * A caller-supplied id is reused only if it is safe to echo into logs and headers.
 */
export function resolveRequestId(req: RequestWithId, res: ServerResponse): string {
  if (req.id) return req.id;
  const incoming = req.headers[REQUEST_ID_HEADER];
  const id = typeof incoming === 'string' && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();
  req.id = id;
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

export function requestIdMiddleware(req: RequestWithId, res: ServerResponse, next: NextFunction): void {
  resolveRequestId(req, res);
  next();
}
