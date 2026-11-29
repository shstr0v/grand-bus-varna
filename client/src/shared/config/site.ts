export const siteName = "Grand Varna Bus";
export const title = "Автобуси във Варна на картата — Grand Varna Bus";
export const description = "Карта на градския транспорт във Варна за следене на автобусите: вижте спирките и показаните позиции на картата, изберете маршрут и го запазете в „Моят транспорт“.";
const deployment = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = new URL(process.env.SITE_URL || (deployment ? `https://${deployment}` : "http://localhost:3000"));
