import { createServerFn } from "@tanstack/react-start";

export const TEAM_EMAIL = "team@divineperception1111.app";
export const TEAM_LABEL = "DP11:11 team";

/**
 * Returns the shared team credentials so an embedded copy of the stockroom can
 * sign itself in. The account is created on first use.
 */
export const getTeamCredentials = createServerFn({ method: "POST" }).handler(async () => {
  const password = process.env["TEAM_ACCOUNT_PASSWORD"];
  if (!password) throw new Error("Team account password is not configured.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const existing = list?.users?.find((u) => u.email?.toLowerCase() === TEAM_EMAIL);

  if (!existing) {
    await supabaseAdmin.auth.admin.createUser({
      email: TEAM_EMAIL,
      password,
      email_confirm: true,
      user_metadata: { display_name: TEAM_LABEL },
    });
  } else {
    // keep the stored password authoritative
    await supabaseAdmin.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
  }

  return { email: TEAM_EMAIL, password };
});
