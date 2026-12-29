export function getSupabaseConfig() {
  const value = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value || !key) return null;

  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      return null;
    }
    return { restUrl: `${url.origin}/rest/v1/`, key };
  } catch {
    return null;
  }
}

export function getSupabaseHeaders(key) {
  return {
    apikey: key,
    authorization: `Bearer ${key}`,
  };
}
