import { PRODUCTS, NAME_PATTERN, DISCORD_NAME_PATTERN } from "../../products.js";
import { getSupabaseConfig, getSupabaseHeaders } from "./_lib/supabase.mjs";

const MAX_REQUEST_BYTES = 5.5 * 1024 * 1024;
const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;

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

function getWebhookUrl() {
  const value = process.env.DISCORD_WEBHOOK_URL;
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      url.hostname === "discord.com" &&
      /^\/api\/webhooks\/\d+\/[^/]+$/.test(url.pathname) &&
      !url.search &&
      !url.hash
      ? url
      : null;
  } catch {
    return null;
  }
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return reply(405, { error: "Use POST to submit an order." });
  }

  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return reply(503, {
      error: "This order was not submitted because orders are temporarily unavailable. Do not pay again. If you already paid, contact staff on Discord with your order ID and payment screenshot.",
    });
  }

  if (typeof event.body !== "string") {
    return reply(400, { error: "Order data is missing." });
  }

  const contentType = event.headers?.["content-type"] || event.headers?.["Content-Type"];
  if (!contentType?.toLowerCase().startsWith("multipart/form-data;")) {
    return reply(400, { error: "Order data must be sent as a form." });
  }

  const requestBytes = Buffer.from(event.body, event.isBase64Encoded ? "base64" : "utf8");
  if (requestBytes.byteLength > MAX_REQUEST_BYTES) {
    return reply(413, { error: "The order or screenshot is too large. Please choose a smaller image." });
  }

  let form;
  try {
    const request = new Request("http://localhost/api/order", {
      method: "POST",
      headers: { "content-type": contentType },
      body: requestBytes,
    });
    form = await request.formData();
  } catch {
    return reply(400, { error: "Order form could not be read. Please try again." });
  }

  const productId = form.get("product");
  const username = form.get("username");
  const edition = form.get("edition");
  const discord = form.get("discord");
  const orderId = form.get("orderId");
  const publicFeed = form.get("publicFeed");
  const screenshot = form.get("screenshot");
  const product = typeof productId === "string" && PRODUCTS.find((item) => item.id === productId);

  if (!product) return reply(400, { error: "Please select a valid store item." });
  if (typeof username !== "string" || !NAME_PATTERN.test(username)) {
    return reply(400, { error: "Enter a valid in-game name." });
  }
  if (edition !== "Java" && edition !== "Bedrock") {
    return reply(400, { error: "Choose Java or Bedrock edition." });
  }
  if (typeof discord !== "string" || (discord && !DISCORD_NAME_PATTERN.test(discord))) {
    return reply(400, { error: "Enter a valid Discord username or leave it blank." });
  }
  if (publicFeed !== null && publicFeed !== "true" && publicFeed !== "false") {
    return reply(400, { error: "Choose whether to include your name in the public recent-purchases list." });
  }
  if (typeof orderId !== "string" || !/^RMC-[A-Z0-9]{6}$/.test(orderId)) {
    return reply(400, { error: "Order ID is invalid. Please start the order again." });
  }
  if (
    !screenshot ||
    typeof screenshot !== "object" ||
    typeof screenshot.arrayBuffer !== "function" ||
    typeof screenshot.size !== "number" ||
    screenshot.size === 0 ||
    screenshot.size > MAX_SCREENSHOT_BYTES
  ) {
    return reply(400, { error: "Upload a payment screenshot smaller than 5 MB." });
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(screenshot.type)) {
    return reply(400, { error: "Upload a JPG, PNG, or WebP payment screenshot." });
  }

  const screenshotName = {
    "image/jpeg": "payment.jpg",
    "image/png": "payment.png",
    "image/webp": "payment.webp",
  }[screenshot.type];
  const payload = {
    username: "RuinMC Store Orders",
    allowed_mentions: { parse: [] },
    embeds: [{
      title: "New store order",
      color: 14233628,
      timestamp: new Date().toISOString(),
      fields: [
        { name: "Order ID", value: orderId, inline: true },
        { name: "Purchased item", value: product.name, inline: true },
        { name: "Category", value: product.type, inline: true },
        ...(product.items
          ? [{ name: "Bundle includes", value: product.items.join("\n").slice(0, 1024) }]
          : product.detail
            ? [{ name: "Details", value: product.detail, inline: true }]
            : []),
        { name: "Amount", value: `₹${product.price}`, inline: true },
        { name: "In-game name", value: username, inline: true },
        { name: "Edition", value: edition, inline: true },
        { name: "Discord username", value: discord || "Not provided", inline: true },
      ],
      image: { url: `attachment://${screenshotName}` },
    }],
  };

  const discordForm = new FormData();
  discordForm.set("payload_json", JSON.stringify(payload));
  discordForm.set(
    "files[0]",
    new Blob([await screenshot.arrayBuffer()], { type: screenshot.type }),
    screenshotName,
  );

  let response;
  try {
    response = await fetch(webhookUrl, {
      method: "POST",
      body: discordForm,
      redirect: "error",
    });
  } catch {
    return reply(502, { error: "Order could not reach Discord. Please try again or contact staff." });
  }

  if (!response.ok) {
    return reply(502, { error: "Order could not reach Discord. Please try again or contact staff." });
  }

  let recentPurchaseSaved = null;
  if (publicFeed === "true") {
    const config = getSupabaseConfig();
    if (!config) {
      recentPurchaseSaved = false;
    } else {
      try {
        const saved = await fetch(
          `${config.restUrl}recent_purchases?on_conflict=order_id`,
          {
            method: "POST",
            headers: {
              ...getSupabaseHeaders(config.key),
              "content-type": "application/json",
              prefer: "resolution=merge-duplicates,return=minimal",
            },
            body: JSON.stringify([{
              order_id: orderId,
              username,
              product: product.label,
            }]),
          },
        );
        recentPurchaseSaved = saved.ok;
      } catch {
        recentPurchaseSaved = false;
      }
    }
  }

  return reply(200, { ok: true, recentPurchaseSaved });
}
