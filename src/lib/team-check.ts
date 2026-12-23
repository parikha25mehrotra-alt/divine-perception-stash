// The two logins allowed into the stockroom (same list as the database rules).
export const TEAM_EMAILS = ["team@divineperception1111.app", "editorjob@gmail.com"];

export function assertTeam(claims: unknown) {
  const email = String((claims as { email?: unknown } | null)?.email ?? "").toLowerCase();
  if (!TEAM_EMAILS.includes(email)) throw new Error("Only the stockroom team can do this.");
}
