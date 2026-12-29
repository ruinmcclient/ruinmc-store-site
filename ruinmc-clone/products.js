// Prices, products and links. The page and the order function both read this file.
export const DISCORD = "https://discord.gg/rSKmfDBaA6";

const rank = (id, name, price) => ({ id, name, price, type: "Rank", detail: "30 days", label: `${name} rank (30 days)`, img: `/img/${id}.png` });
const gems = (n, price) => ({ id: `gems-${n}`, name: `${n} Gems`, price, type: "Gems", detail: "", label: `${n} Gems`, img: `/img/gems-${n}.svg` });
const key = (id, name, price) => ({ id: `key-${id}`, name: `${name} Key 2x`, price, type: "Crate key", detail: "2 keys", label: `${name} Key x2`, img: `/img/key-${id}.svg` });

const SINGLES = [
  rank("rank-ruin-plus", "Ruin+", 299),
  rank("rank-royal", "Royal", 199),
  rank("rank-captain", "Captain", 99),
  rank("rank-seaman", "Seaman", 49),
  gems(3000, 500),
  gems(1000, 300),
  gems(500, 150),
  gems(100, 100),
  gems(50, 50),
  key("special", "Special", 100),
  key("matrix", "Matrix", 80),
  key("arcane", "Arcane", 50),
  key("party", "Party", 30),
];

// A bundle is a list of the products above, sold together at one lower price.
const bundle = (id, name, price, ids) => {
  const parts = ids.map((part) => SINGLES.find((p) => p.id === part));
  const items = parts.map((p) => p.label);
  const separate = parts.reduce((sum, p) => sum + p.price, 0);
  return { id: `bundle-${id}`, name, price, type: "Bundle", detail: "", items, separate, label: `${name}: ${items.join(", ")}`, img: `/img/bundle-${id}.webp` };
};

export const PRODUCTS = [
  ...SINGLES,
  bundle("ruinmc", "RuinMC Bundle", 810, ["rank-ruin-plus", "gems-1000", "key-special", "key-matrix", "key-arcane", "key-party"]),
  bundle("royal", "Royal Bundle", 480, ["rank-royal", "gems-500", "key-matrix", "key-arcane", "key-party"]),
  bundle("seaman", "Seaman Bundle", 169, ["rank-seaman", "gems-50", "key-arcane", "key-party"]),
];

export const EDITIONS = ["Java", "Bedrock"];

// Java names, plus Bedrock names that start with "." or "*" or contain spaces.
export const NAME_PATTERN = /^[.*]?[A-Za-z0-9_][A-Za-z0-9_ ]{1,18}[A-Za-z0-9_]$/;

// Discord names are optional. Backticks and line breaks would break the staff message.
export const DISCORD_NAME_PATTERN = /^[^`\r\n]{2,40}$/;
