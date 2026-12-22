// Repository admin check (D-FW61, D-IT19). Only `admin` counts; a failed read is not admin.
export const ADMIN_ROLES = Object.freeze(['admin']);
export async function adminOk(actor, gh) {
  if (!actor) return false;
  try {
    const r = await gh.req('GET', `/repos/{repo}/collaborators/${encodeURIComponent(actor)}/permission`);
    return ADMIN_ROLES.includes(r?.role_name) || ADMIN_ROLES.includes(r?.permission);
  } catch {
    return false;
  }
}
