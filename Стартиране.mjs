// Стартира локално клиента и сървъра от разархивирания конкурсен комплект.
import { existsSync, copyFileSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parseEnv } from "node:util";

const root = path.dirname(fileURLToPath(import.meta.url));
const client = path.join(root, "client");
const server = path.join(root, "server");

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const processHandle = spawn(command, args, { cwd, stdio: "inherit" });
    processHandle.once("error", reject);
    processHandle.once("exit", (status, signal) => {
      if (status === 0) resolve();
      else reject(new Error(`${command} приключи с ${signal ?? status}.`));
    });
  });
}

try {
  const settings = path.join(server, ".env");
  if (!existsSync(settings)) copyFileSync(path.join(server, ".env.example"), settings);
  let clientSettings = path.join(client, ".env.local");
  if (!existsSync(clientSettings)) {
    const base = path.join(client, ".env");
    if (existsSync(base)) clientSettings = base;
    else copyFileSync(path.join(client, ".env.example"), clientSettings);
  }
  // Next.js дава предимство на .env.local пред .env.
  const baseFile = path.join(client, ".env");
  const baseConfig = existsSync(baseFile) ? parseEnv(readFileSync(baseFile, "utf8")) : {};
  const localConfig = parseEnv(readFileSync(clientSettings, "utf8"));
  if (!(process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? localConfig.NEXT_PUBLIC_MAPBOX_TOKEN ?? baseConfig.NEXT_PUBLIC_MAPBOX_TOKEN)?.trim()) {
    throw new Error(`Въведете публичния ключ NEXT_PUBLIC_MAPBOX_TOKEN в ${clientSettings} и стартирайте отново.`);
  }
  const compose = ["compose", "-f", "docker-compose.dev.yml"];
  await run("docker", [...compose, "up", "-d", "--build", "--wait"], server);
  await run("docker", [...compose, "exec", "-T", "backend", "python", "-m", "app.entrypoint.seed_demo"], server);
  await run("bun", ["install", "--frozen-lockfile"], client);
  await run("bun", ["run", "build"], client);
  await run("bun", ["start", "--hostname", "0.0.0.0"], client);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
