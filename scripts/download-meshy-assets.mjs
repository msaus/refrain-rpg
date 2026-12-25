import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const apiKey = process.env.MESHY_API_KEY;
if (!apiKey) throw new Error("MESHY_API_KEY repository secret is required.");

const tasks = JSON.parse(process.env.MESHY_TASKS ?? "{}");
const expected = ["rig", "idle", "walk", "attack", "damage", "victory"];
for (const name of expected) {
  const taskId = tasks[name] ?? tasks[`${name}_task_id`];
  if (typeof taskId !== "string" || !taskId) {
    throw new Error(`Missing Meshy task ID for ${name}.`);
  }
}

const headers = { Authorization: `Bearer ${apiKey}` };
const allowedHost = "assets.meshy.ai";

async function getTask(id, name) {
  const response = await fetch(`https://api.meshy.ai/openapi/v2/tasks/${encodeURIComponent(id)}`, { headers });
  if (!response.ok) throw new Error(`Meshy task lookup failed for ${name}: HTTP ${response.status}. Check API key and task ID/API compatibility.`);
  const task = await response.json();
  if (task.status !== "SUCCEEDED") throw new Error(`Meshy task ${name} is not SUCCEEDED (status: ${task.status ?? "unknown"}).`);
  const url = task.output?.model_urls?.glb ?? task.model_urls?.glb ?? task.preview_glb_url;
  if (!url) throw new Error(`Meshy task ${name} has no GLB URL in its API response (checked output.model_urls.glb, model_urls.glb, and preview_glb_url).`);
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== allowedHost) {
    throw new Error(`Unexpected download host for ${name}; refusing to fetch it.`);
  }
  return url;
}

async function download(url, name) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`GLB download failed for ${name}: HTTP ${response.status}.`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 20 || bytes.subarray(0, 4).toString("ascii") !== "glTF") {
    throw new Error(`Downloaded file for ${name} is not a valid GLB container.`);
  }
  if (bytes.length > 90 * 1024 * 1024) {
    throw new Error(`GLB for ${name} exceeds the 90 MiB GitHub safety limit.`);
  }
  const path = join("public/assets/characters/source/leon", `${name}.glb`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
  process.stdout.write(`Downloaded ${name}: ${bytes.length} bytes\n`);
}

for (const name of expected) {
  const taskId = tasks[name] ?? tasks[`${name}_task_id`];
  const url = await getTask(taskId, name);
  await download(url, name);
}
