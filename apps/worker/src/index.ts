import { defaultRegistry, type SourceAdapter } from "@bacamanhwa/adapters";

export interface CircuitState {
  status: "healthy" | "degraded" | "down";
  consecutiveFailures: number;
  cooldownUntil: number;
}

const circuits = new Map<string, CircuitState>();

function getCircuit(adapterId: string): CircuitState {
  let state = circuits.get(adapterId);
  if (!state) {
    state = { status: "healthy", consecutiveFailures: 0, cooldownUntil: 0 };
    circuits.set(adapterId, state);
  }
  return state;
}

export async function pollAdapter(adapter: SourceAdapter): Promise<void> {
  const circuit = getCircuit(adapter.id);
  const now = Date.now();

  if (circuit.status === "down" && now < circuit.cooldownUntil) {
    console.log(`[worker] skipping ${adapter.id} (circuit open)`);
    return;
  }

  try {
    const updates = await adapter.getLatestUpdates(1);
    circuit.consecutiveFailures = 0;
    circuit.status = "healthy";
    console.log(`[worker] synced ${updates.length} updates from ${adapter.id} (${adapter.language})`);
  } catch (err) {
    circuit.consecutiveFailures += 1;
    if (circuit.consecutiveFailures >= 5) {
      circuit.status = "down";
      circuit.cooldownUntil = now + 15 * 60 * 1000;
    } else if (circuit.consecutiveFailures >= 2) {
      circuit.status = "degraded";
    }
    console.error(`[worker] failed polling ${adapter.id}:`, err);
  }
}

async function main() {
  const adapters = defaultRegistry.list();
  console.log(`[worker] BacaManhwa scraper worker started (${adapters.length} registered adapters)`);

  for (const adapter of adapters) {
    await pollAdapter(adapter);
  }
}

main().catch((err) => {
  console.error("[worker] fatal error:", err);
  process.exit(1);
});

