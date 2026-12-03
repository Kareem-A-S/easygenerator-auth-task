/**
 * Compact request/response shapes for logs. pino's defaults dump every request and
 * response header (~2 KB per line); these keep only what an investigation needs.
 * Headers are never logged, so cookies and Authorization can't leak by construction.
 */

/** What pino-std-serializers hands a custom serializer (raw = the original request). */
interface SerializedReq {
  id?: unknown;
  method?: string;
  url?: string;
  remoteAddress?: string;
  raw?: { ip?: string };
}

interface SerializedRes {
  statusCode?: number;
}

export interface LoggedReq {
  id?: unknown;
  method?: string;
  url?: string;
  /** Real client IP: Express resolves it from X-Forwarded-For when TRUST_PROXY is set. */
  ip?: string;
}

export function serializeReq(req: SerializedReq): LoggedReq {
  return {
    id: req.id,
    method: req.method,
    url: req.url,
    ip: req.raw?.ip ?? req.remoteAddress,
  };
}

export function serializeRes(res: SerializedRes): { statusCode?: number } {
  return { statusCode: res.statusCode };
}
