// Last published catalogue, used when Varna Traffic cannot serve the directory.
const fallback: Record<number, string> = {
  "7": "7",
  "9": "9",
  "10": "10",
  "12": "12",
  "13": "13",
  "14": "14",
  "17": "17",
  "117": "17a",
  "18": "18",
  "1018": "18a",
  "20": "20",
  "22": "22",
  "23": "23",
  "29": "29",
  "30": "30",
  "31": "31",
  "131": "31a",
  "32": "32",
  "36": "36",
  "37": "37",
  "39": "39",
  "40": "40",
  "41": "41",
  "46": "46",
  "55": "55",
  "60": "60",
  "82": "82",
  "83": "83",
  "88": "88",
  "109": "109",
  "118": "118",
  "1118": "118a",
  "148": "148",
  "209": "209",
  "409": "409"
};

let catalog = fallback;
let expiresAt = 0;
let pending: Promise<Record<number, string>> | undefined;

async function refreshCatalog() {
  try {
    const response = await fetch("https://www.varnatraffic.com/bg/Line/Routes", {
      cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error("Line directory unavailable");
    const html = await response.text();
    const links = html.matchAll(/<a\b[^>]*href=["']\/(?:bg\/)?Line\/Routes\/(\d+)["'][^>]*>\s*([^<>]+?)\s*<\/a>/gi);
    const entries = Array.from(links, match => [match[1], match[2].trim()]);
    if (!entries.length) throw new Error("Empty line directory");
    // The selected line is absent from the picker. Its ID is in the language link.
    const selectedId = html.match(/href="\/en\/Line\/Routes\/(\d+)"/i)?.[1];
    const selectedLabel = html.match(/<span class="line-label">([^<]+)<\/span>/i)?.[1];
    if (selectedId && selectedLabel) entries.push([selectedId, selectedLabel.trim()]);
    catalog = Object.fromEntries(entries);
    expiresAt = Date.now() + 60 * 60_000;
  } catch {
    expiresAt = Date.now() + 60_000;
  }
  return catalog;
}

export function getLineCatalog() {
  if (Date.now() < expiresAt) return Promise.resolve(catalog);
  pending ??= refreshCatalog().finally(() => { pending = undefined; });
  return pending;
}
