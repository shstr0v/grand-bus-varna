// The two native Mapbox symbols use the same artwork, dimensions and font as BusPin.
export const PIN_IMAGE = "varna-bus-pin";
export const BADGE_PREFIX = "varna-bus-line-";
export const PIXEL_RATIO = 3;

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width * PIXEL_RATIO;
  element.height = height * PIXEL_RATIO;
  const ctx = element.getContext("2d");
  if (!ctx) throw new Error("Unable to draw bus icons");
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO);
  return ctx;
}

async function loadSvg(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function pixels(ctx: CanvasRenderingContext2D) {
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export async function loadBusImages() {
  const family = getComputedStyle(document.body).getPropertyValue("--font-rounded").trim() || "system-ui";
  const font = `700 12px ${family}, ui-rounded, system-ui, sans-serif`;
  const [shape, bus] = await Promise.all([
    loadSvg(new URL("../../../../Pin.svg", import.meta.url).href),
    loadSvg("/icons/bus.svg"),
    document.fonts.load(font, "0123456789a").catch(() => []),
  ]);
  const ctx = canvas(40, 40);
  ctx.translate(20, 20);
  ctx.drawImage(bus, -10.4, -10.4, 20.8, 20.8);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "white";
  ctx.fillRect(-11, -11, 22, 22);
  ctx.globalCompositeOperation = "destination-over";
  // Align the tip of Pin.svg with true north and rotate around its round body's centre.
  ctx.rotate(-15.25 * Math.PI / 180);
  ctx.scale(32 / 69, 32 / 69);
  ctx.drawImage(shape, -34.29, -39.85, 69, 75);
  const images = new Map([[PIN_IMAGE, pixels(ctx)]]);

  function createBadge(label: string) {
    ctx.font = font;
    const width = Math.max(29, Math.ceil(ctx.measureText(label).width + 12));
    const badge = canvas(width, 20);
    badge.fillStyle = "#111";
    badge.beginPath();
    badge.roundRect(0, 0, width, 20, 3);
    badge.fill();
    badge.font = font;
    badge.textAlign = "center";
    badge.textBaseline = "middle";
    badge.fillStyle = "#00b600";
    badge.fillText(label, width / 2, 10.5);
    return pixels(badge);
  }
  return { images, createBadge };
}
