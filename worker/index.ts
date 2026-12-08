import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";
import express from "express";
import portDatasetUrl from "../data/portsv2-117 field.json?url";
import { buildApiApp } from "../src/lib/apiApp.ts";
import { initializePorts } from "../src/lib/ports.ts";

const PORT = 3000;
const datasetUrl = new URL(portDatasetUrl, "https://assets.local");
let portDataPromise: Promise<void> | undefined;

async function ensurePortData(): Promise<void> {
  if (!portDataPromise) {
    portDataPromise = (async () => {
      const response = await env.ASSETS.fetch(new Request(datasetUrl));
      if (!response.ok) {
        throw new Error(`Failed to load port dataset: HTTP ${response.status}`);
      }
      initializePorts(await response.json());
    })().catch((error: unknown) => {
      // Allow a later request to retry after a transient asset-fetch failure.
      portDataPromise = undefined;
      throw error;
    });
  }
  await portDataPromise;
}

const app = express();

// The dataset is a Vite-emitted static asset, not a 13 MB Worker bundle import.
// Load it once per isolate before the existing synchronous API handlers run.
app.use("/api", async (_request, _response, next) => {
  try {
    await ensurePortData();
    next();
  } catch (error) {
    next(error);
  }
});

app.use(buildApiApp());
app.listen(PORT);

export default httpServerHandler({ port: PORT });
