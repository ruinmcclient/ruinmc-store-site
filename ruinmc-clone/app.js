import { PRODUCTS, NAME_PATTERN, DISCORD_NAME_PATTERN, DISCORD } from "./products.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const text = (sel, value) => ($(sel).textContent = value);

for (const a of $$("[data-discord]")) Object.assign(a, { href: DISCORD, target: "_blank", rel: "noopener" });

const categories = {
  home: { section: "featured", title: "RuinMC Store", description: "A few popular picks from the RuinMC Store." },
  ranks: { section: "ranks", title: "Ranks", description: "Choose a rank and pay securely with PhonePe." },
  bundles: { section: "bundles", title: "Bundles", description: "Pick a bundle of ranks, gems and crate keys." },
  gems: { section: "gems", title: "Gems", description: "Choose a gems pack for your in-game account." },
  keys: { section: "keys", title: "Crate keys", description: "Choose a crate key pack. Each pack includes 2 keys." },
  rules: { section: "rules", title: "Rules", description: "Read the store and server guidelines before ordering." },
};
const requestedCategory = new URLSearchParams(location.search).get("category");
const categoryKey = Object.prototype.hasOwnProperty.call(categories, requestedCategory) ? requestedCategory : "home";
const category = categories[categoryKey];

for (const section of document.querySelectorAll(".store-content > section")) {
  section.hidden = section.id !== category.section;
}
text("h1", category.title === "RuinMC Store" ? category.title : `${category.title} | RuinMC Store`);
document.title = category.title === "RuinMC Store" ? category.title : `${category.title} | RuinMC Store`;
text(".hero-text p", category.description);
for (const link of $$("[data-category]")) {
  if (link.dataset.category === categoryKey) link.setAttribute("aria-current", "page");
}

/* Store shelves */
const card = (p) => `
  <button class="card ${p.id}" data-buy="${p.id}">
    <span class="pic"><img src="${p.img}" alt="" ></span>
    <span class="name">${p.name}</span>
    ${p.items ? `<span class="items">${p.items.map((i) => `<span>${i}</span>`).join("")}</span>` : ""}
    <span class="price">₹${p.price}${p.separate ? ` <small>₹${p.separate} if bought separately</small>` : ""}</span>
    <span class="btn red" aria-hidden="true">Buy</span>
  </button>`;
const fill = (sel, type) => ($(sel).innerHTML = PRODUCTS.filter((p) => p.type === type).map(card).join(""));
const rankDetails = {
  "rank-ruin-plus": {
    prices: "$3.19 · 400৳",
    perks: ["RUIN+ Prefix", "23 Auction House Slots", "34 Homes", "34 Vault Slots", "2x AFK Rewards", "Monthly: 2x Matrix Key"],
    commands: ["/sit", "/anvil", "/smithtable", "/nick", "/beezooka", "/enderchest", "/workbench", "/disposal", "/condense", "/pweather", "/hat", "/lay", "/freemoney"],
    kit: "/img/rank-ruin-plus-kit.png",
  },
  "rank-royal": {
    prices: "$2.13 · 266৳",
    perks: ["ROYAL Prefix", "15 Auction House Slots", "18 Homes", "18 Vault Slots"],
    commands: ["/kit royal", "/sit", "/enderchest", "/anvil", "/nick", "/beezooka", "/workbench", "/disposal", "/condense", "/pweather", "/hat"],
    kit: "/img/rank-royal-kit.png",
  },
  "rank-captain": {
    prices: "$1.06 · 132৳",
    perks: ["CAPTAIN Prefix", "10 Auction House Slots", "12 Homes", "12 Vault Slots"],
    commands: ["/kit captian", "/sit", "/lay", "/anvil", "/enderchest", "/pweather", "/disposal", "/hat", "/nick"],
    kit: "/img/rank-captain-kit.png",
  },
  "rank-seaman": {
    prices: "$0.55 · 78৳",
    perks: ["SEAMAN Prefix", "10 Auction House Slots", "6 Homes", "6 Vault Slots"],
    commands: ["/kit seaman", "/sit", "/anvil", "/nick", "/hat", "/craft"],
    kit: "/img/rank-seaman-kit.png",
  },
};
const rankCard = (product) => `
  <article class="card rank-product-card ${product.id}">
    <span class="pic"><img src="${product.img}" alt="${product.name} rank"></span>
    <span class="name">${product.name}</span>
    <span class="price">₹${product.price} <small>for 30 days</small></span>
    <span class="rank-actions">
      <button type="button" class="btn stone" data-rank-details="${product.id}">Perks &amp; kit</button>
      <button type="button" class="btn red" data-buy="${product.id}">Buy</button>
    </span>
  </article>`;
$(".ranks").innerHTML = PRODUCTS.filter((product) => product.type === "Rank").map(rankCard).join("");
fill(".bundles", "Bundle");
fill(".gems", "Gems");
fill(".keys", "Crate key");
const fillFeatured = (selector, type, count) => {
  $(selector).innerHTML = PRODUCTS.filter((product) => product.type === type).slice(0, count).map(card).join("");
};
fillFeatured(".featured-ranks", "Rank", 2);
fillFeatured(".featured-bundles", "Bundle", 1);
fillFeatured(".featured-gems", "Gems", 1);
fillFeatured(".featured-keys", "Crate key", 1);

const rankDialog = $("#rank-details");
function showRankDetails(product) {
  if (!product) return;
  const details = rankDetails[product.id];
  if (!details) return;
  text("#rank-details-title", `${product.name} Rank`);
  text("#rank-details-price", `₹${product.price} · ${details.prices}`);
  const perks = $("#rank-perks");
  const commands = $("#rank-commands");
  perks.replaceChildren(...details.perks.map((perk) => {
    const item = document.createElement("li");
    item.textContent = perk;
    return item;
  }));
  commands.replaceChildren(...details.commands.map((command) => {
    const item = document.createElement("li");
    item.textContent = command;
    return item;
  }));
  const preview = $("#rank-kit-preview");
  preview.src = details.kit;
  preview.alt = `${product.name} kit preview`;
  $("#rank-buy").dataset.buy = product.id;
  rankDialog.showModal();
}

async function updateServerStatus() {
  const dot = $("#server-dot");
  try {
    const response = await fetch("https://api.mcsrvstat.us/3/play.ruinmc.fun:20054", {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Server status request failed (${response.status}).`);
    const status = await response.json();
    const online = status.online === true;
    dot.classList.toggle("online", online);
    dot.classList.toggle("offline", !online);
    text("#server-status", online ? "Online" : "Offline");
    const players = status.players;
    text(
      "#server-players",
      online && Number.isFinite(players?.online)
        ? `${players.online} / ${players.max ?? "?"} players online`
        : online ? "Player count unavailable" : "Server is not accepting players",
    );
  } catch {
    dot.classList.remove("online");
    dot.classList.add("offline");
    text("#server-status", "Status unavailable");
    text("#server-players", "Could not check the server right now.");
  }
}

updateServerStatus();
setInterval(updateServerStatus, 60000);

async function updateRecentPurchases() {
  const state = $("#recent-orders-state");
  const list = $("#recent-orders");
  try {
    const response = await fetch("/api/recent-orders", { cache: "no-store" });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("Recent purchases are unavailable right now.");
    }
    if (!response.ok) {
      const message = result && typeof result.error === "string" ? result.error : "Recent purchases are unavailable.";
      throw new Error(message);
    }
    if (!result || !Array.isArray(result.purchases)) throw new Error("Recent purchase data is invalid.");
    list.replaceChildren();
    if (result.purchases.length === 0) {
      text("#recent-orders-state", "No opted-in purchases yet.");
      return;
    }
    for (const purchase of result.purchases) {
      const entry = document.createElement("li");
      const buyer = document.createElement("span");
      const product = document.createElement("span");
      buyer.className = "recent-item";
      buyer.textContent = `${purchase.username} bought`;
      product.className = "recent-product";
      product.textContent = purchase.product;
      entry.append(buyer, product);
      list.append(entry);
    }
    text("#recent-orders-state", "Latest opted-in purchases");
  } catch (error) {
    text(
      "#recent-orders-state",
      error instanceof Error ? error.message : "Recent purchases are unavailable right now.",
    );
  }
}

updateRecentPurchases();
setInterval(updateRecentPurchases, 60000);

for (const b of $$("[data-copy]")) {
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = "Copied";
    } catch {
      b.textContent = "Not copied";
    }
    setTimeout(() => (b.textContent = "Copy"), 1600);
  };
}

/* Checkout */
const dialog = $("#checkout");
let order = {};
let sending = false;

function go(step) {
  order.step = step;
  for (const el of $$("[data-step]")) el.hidden = Number(el.dataset.step) !== step;
  $$(".steps li").forEach((li, i) => {
    li.className = i < step ? "past" : "";
    i === step ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current");
  });
  dialog.scrollTop = 0;
}

function setShot(blob) {
  if (order.url) URL.revokeObjectURL(order.url);
  order.shot = blob;
  order.url = blob ? URL.createObjectURL(blob) : "";
  $("#shot-img").hidden = !blob;
  if (blob) $("#shot-img").src = $("#r-shot").src = order.url;
  text("#shot-text", blob ? "Change screenshot" : "Choose screenshot");
}

function open(product) {
  setShot(null);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const id = [...crypto.getRandomValues(new Uint8Array(6))].map((n) => chars[n % 32]).join("");
  order = { product, id: `RMC-${id}` };
  const price = `₹${product.price}`;
  $("#item-img").src = product.img;
  text("#item-name", product.name);
  text("#item-price", product.type === "Rank" ? `${price} for 30 days` : price);
  text("#pay-amount", price);
  text("#r-item", product.label);
  text("#r-price", price);
  text("#d-item", product.name);
  text("#d-id", order.id);
  $("#public-feed").checked = false;
  $("#shot").value = "";
  for (const e of $$(".err")) e.textContent = "";
  go(0);
  dialog.showModal();
  $("#name").focus();
}

document.addEventListener("click", (e) => {
  const rank = e.target.closest("[data-rank-details]");
  if (rank) {
    showRankDetails(PRODUCTS.find((product) => product.id === rank.dataset.rankDetails));
    return;
  }
  const buy = e.target.closest("[data-buy]");
  if (buy) {
    if (rankDialog.open) rankDialog.close();
    open(PRODUCTS.find((p) => p.id === buy.dataset.buy));
    return;
  }
  if (e.target.closest("[data-close-rank]")) {
    rankDialog.close();
    return;
  }
  if (e.target.closest("[data-back]") && !sending) go(order.step - 1);
  if (e.target.closest("[data-close], .close") && !sending) dialog.close();
});
dialog.addEventListener("cancel", (e) => sending && e.preventDefault());

$('form[data-step="0"]').onsubmit = (e) => {
  e.preventDefault();
  const name = $("#name").value.trim();
  const ok = NAME_PATTERN.test(name);
  text("#name-err", ok ? "" : name ? "Use 3 or more letters, numbers or _ only." : "Enter your in-game name.");
  const edition = $("[name=edition]:checked")?.value;
  text("#edition-err", edition ? "" : "Choose Java or Bedrock.");
  const discord = $("#discord").value.trim();
  const discordOk = !discord || DISCORD_NAME_PATTERN.test(discord);
  text("#discord-err", discordOk ? "" : "Use 2 to 40 characters, without the ` symbol.");
  if (!ok) return $("#name").focus();
  if (!edition) return $("[name=edition]").focus();
  if (!discordOk) return $("#discord").focus();
  Object.assign(order, { name, edition, discord, publicFeed: $("#public-feed").checked });
  text("#r-edition", edition);
  text("#r-discord", discord || "Not given");
  text("#r-name", name);
  text("#d-name", name);
  go(1);
};

// An error goes away as soon as the player changes that field.
$('form[data-step="0"]').oninput = (e) => {
  const error = $(`#${e.target.name}-err`);
  if (error) error.textContent = "";
};

// Shrinks the screenshot so it uploads fast and stays under the size limit.
async function shrink(file) {
  const img = new Image();
  const src = URL.createObjectURL(file);
  try {
    img.src = src;
    await img.decode();
    const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    if (!blob) throw new Error("no image");
    return blob;
  } finally {
    URL.revokeObjectURL(src);
  }
}

$("#shot").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const current = order;
  text("#shot-err", "");
  try {
    const blob = await shrink(file);
    if (current === order) setShot(blob);
  } catch {
    setShot(null);
    text("#shot-err", "This file did not open. Upload a JPG or PNG screenshot.");
  }
  e.target.value = "";
};

$('form[data-step="1"]').onsubmit = (e) => {
  e.preventDefault();
  if (!order.shot) return text("#shot-err", "Pay first, then upload your payment screenshot.");
  go(2);
};

$('form[data-step="2"]').onsubmit = async (e) => {
  e.preventDefault();
  if (sending) return;
  sending = true;
  const btn = $("#send");
  btn.disabled = true;
  btn.textContent = "Sending order";
  text("#send-err", "");
  const body = new FormData();
  body.set("product", order.product.id);
  body.set("username", order.name);
  body.set("edition", order.edition);
  body.set("discord", order.discord);
  body.set("orderId", order.id);
  body.set("publicFeed", String(order.publicFeed));
  body.set("screenshot", order.shot, "payment.jpg");
  try {
    const res = await fetch("/api/order", { method: "POST", body });
    const data = await res.json();
    if (!res.ok) {
      const busy = res.status === 429 ? "Too many tries. Wait one minute and press Confirm order again." : "";
      throw new Error(data.error || busy || "Your order did not reach us. Do not pay again. Press Confirm order once more.");
    }
    const feedNotice = $("#done-feed-status");
    feedNotice.hidden = data.recentPurchaseSaved === false ? false : true;
    text(
      "#done-feed-status",
      data.recentPurchaseSaved === false
        ? "Your order reached staff, but the recent-purchases feed could not be updated."
        : "",
    );
    go(3);
    $(".done").focus();
  } catch (err) {
    text("#send-err", err instanceof TypeError ? "No internet connection. Do not pay again. Press Confirm order once more." : err.message);
  } finally {
    sending = false;
    btn.disabled = false;
    btn.textContent = "Confirm order";
  }
};
