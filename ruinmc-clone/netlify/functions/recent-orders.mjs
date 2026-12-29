import { getSupabaseConfig, getSupabaseHeaders } from "./_lib/supabase.mjs";

function reply(statusCode, message) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
    body: JSON.stringify(message),
  };
}

export async function handler(event) {
  if (event.httpMethod !== "GET") {
    return reply(405, { error: "Use GET to read recent purchases." });
  }

  const config = getSupabaseConfig();
  if (!config) {
    return reply(503, { error: "Recent purchases are not configured." });
  }

  try {
    const response = await fetch(
      `${config.restUrl}recent_purchases?select=username,product,created_at&order=created_at.desc&limit=5`,
      { headers: getSupabaseHeaders(config.key), cache: "no-store" },
    );
    if (!response.ok) {
      return reply(502, { error: "Recent purchases could not be loaded." });
    }
    const purchases = await response.json();
    if (!Array.isArray(purchases)) {
      return reply(502, { error: "Recent purchase data is invalid." });
    }
    return reply(200, { purchases });
  } catch {
    return reply(502, { error: "Recent purchases could not be loaded." });
  }
}
