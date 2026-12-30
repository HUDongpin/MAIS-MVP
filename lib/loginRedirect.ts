/** Post-login redirect targets, shared by `/login` and `/change-password`. */

export type LoginRole = "student" | "teacher" | "parent" | "admin";

// `.invalid` is reserved (RFC 2606), so it can never be a real deployment.
const PROBE_ORIGIN = "https://mais.invalid";

/**
 * Returns the normalized in-app path for a user-supplied `?next=` value, or
 * `null` when it is not one.
 *
 * Prefix checks cannot decide this: browsers read `/\evil.example` and
 * `/<TAB>/evil.example` as `//evil.example`. So resolve the value with the same
 * URL parser the browser uses and require it to stay on the probe origin.
 */
export function sameOriginPath(value: string | null | undefined): string | null {
  if (!value?.startsWith("/")) return null;
  try {
    const resolved = new URL(value, PROBE_ORIGIN);
    if (resolved.origin !== PROBE_ORIGIN) return null;
    const path = `${resolved.pathname}${resolved.search}${resolved.hash}`;
    // The browser parses the returned string again, and `/%2e//evil.example`
    // normalizes to `//evil.example`, which names a host whatever it is.
    return path.startsWith("//") ? null : path;
  } catch {
    return null;
  }
}

export function workspaceForRole(role?: LoginRole) {
  if (role === "teacher" || role === "admin") return "/teacher/dashboard";
  if (role === "parent") return "/parent";
  return "/dashboard";
}

function nextPathStartsWith(value: string, root: string) {
  return value === root || value.startsWith(`${root}/`);
}

/**
 * Where a successful login lands: `next`, unless it belongs to another role's
 * workspace. This only picks a landing page; the pages enforce their own access.
 */
export function safeWorkspaceTarget(value: string | null, role?: LoginRole) {
  const target = sameOriginPath(value);
  if (!target) return workspaceForRole(role);
  if (role === "teacher" || role === "admin") return nextPathStartsWith(target, "/teacher") ? target : workspaceForRole(role);
  if (role === "parent") return nextPathStartsWith(target, "/parent") ? target : workspaceForRole(role);
  if (role === "student" && (nextPathStartsWith(target, "/teacher") || nextPathStartsWith(target, "/parent"))) {
    return workspaceForRole(role);
  }
  return target;
}

/** Where `/change-password` lands. Never back to `/login`, which the user has just left. */
export function safeChangePasswordTarget(value: string | null, role?: LoginRole) {
  const target = sameOriginPath(value);
  return target && !target.startsWith("/login") ? target : workspaceForRole(role);
}
