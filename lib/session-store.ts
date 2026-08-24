import { randomUUID } from "crypto";

type SessionRecord = { token: string; createdAt: number };
const globalStore = globalThis as typeof globalThis & { __niveshSessions?: Map<string, SessionRecord> };
const sessions = globalStore.__niveshSessions ?? new Map<string, SessionRecord>();
globalStore.__niveshSessions = sessions;

export const SESSION_COOKIE = "nivesh_session";

export function createSession(token: string) {
  const id = randomUUID();
  sessions.set(id, { token, createdAt: Date.now() });
  return id;
}
export function getToken(id?: string) { return id ? sessions.get(id)?.token : undefined; }
export function clearSession(id?: string) { if (id) sessions.delete(id); }
