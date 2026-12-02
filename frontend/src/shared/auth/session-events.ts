/**
 * Tiny in-app event bus so the HTTP layer can report "the server said 401"
 * without importing React or the query cache (keeps layers one-directional).
 */
export type SessionEvent = 'unauthorized';

const target = new EventTarget();

export const sessionEvents = {
  emit(event: SessionEvent): void {
    target.dispatchEvent(new Event(event));
  },
  on(event: SessionEvent, handler: () => void): () => void {
    target.addEventListener(event, handler);
    return () => target.removeEventListener(event, handler);
  },
};

/** Cross-tab channel: signing out in one tab signs out every open tab. */
export const AUTH_CHANNEL = 'easygen-auth';
export type AuthBroadcast = { type: 'signed-out' };
