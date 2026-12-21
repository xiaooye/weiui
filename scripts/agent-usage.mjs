// What a Claude Code session and its subagents cost, read from the session logs on this machine
// and printed as one JSON line. A subscription meters every call's whole context, so the cost of
// a subagent is its calls times its context, not the size it ends at: this reports both, and the
// figures SUBAGENT-PLAN.md's run rules name (how many ran at once, which spawned agents, models).
//
//   node scripts/agent-usage.mjs <session id or its first characters>
//     --project <folder under ~/.claude/projects>   default: every project
//     --top <n>                                      the n costliest subagents, default 10
import { readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : args.splice(at, 2)[1];
};
const project = option("project");
const top = Number(option("top", "10"));
const session = args[0];
if (!session) {
  console.error(
    "usage: node scripts/agent-usage.mjs <session id> [--project <folder>] [--top <n>]",
  );
  process.exit(2);
}

const root = join(homedir(), ".claude", "projects");
function transcripts(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return transcripts(path);
    return name.endsWith(".jsonl") ? [path] : [];
  });
}
const files = (project ? [project] : readdirSync(root)).flatMap((folder) =>
  readdirSync(join(root, folder))
    .filter((name) => name.startsWith(session))
    .flatMap((name) => {
      const path = join(root, folder, name);
      return statSync(path).isDirectory() ? transcripts(path) : [path];
    }),
);
if (files.length === 0) {
  console.error(`No session starts with "${session}" under ${root}`);
  process.exit(1);
}

const sum = () => ({ calls: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
const add = (into, usage) => {
  into.calls += 1;
  into.output += usage.output_tokens ?? 0;
  into.cacheRead += usage.cache_read_input_tokens ?? 0;
  into.cacheWrite += usage.cache_creation_input_tokens ?? 0;
};
const totals = sum();
const byModel = {};
const slots = new Map();
const agents = [];
let nested = 0;
for (const file of files) {
  const sub = /[\\/]subagents[\\/]/.test(file);
  const seen = new Set();
  const agent = { file: basename(file, ".jsonl"), ...sum(), peakContext: 0, task: "" };
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line) continue;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    const message = row.message ?? {};
    const content = Array.isArray(message.content) ? message.content : [];
    if (sub)
      nested += content.filter((part) => part?.type === "tool_use" && part.name === "Agent").length;
    if (!agent.task && row.type === "user") {
      const text = typeof message.content === "string" ? message.content : (content[0]?.text ?? "");
      agent.task = text.replace(/\s+/g, " ").slice(0, 80);
    }
    const usage = message.usage;
    const key = `${message.id}/${row.requestId}`;
    if (!usage || message.model === "<synthetic>" || seen.has(key)) continue;
    seen.add(key);
    add(agent, usage);
    add(totals, usage);
    byModel[message.model] ??= { ...sum(), subagents: 0 };
    add(byModel[message.model], usage);
    agent.model = message.model;
    agent.start ??= row.timestamp;
    agent.end = row.timestamp;
    agent.peakContext = Math.max(
      agent.peakContext,
      (usage.input_tokens ?? 0) +
        (usage.cache_read_input_tokens ?? 0) +
        (usage.cache_creation_input_tokens ?? 0),
    );
    if (sub && row.timestamp) {
      // Ten-minute slots: `2026-12-17T06:2`.
      const slot = row.timestamp.slice(0, 15);
      slots.set(slot, (slots.get(slot) ?? new Set()).add(file));
    }
  }
  if (sub && agent.calls > 0) {
    agents.push(agent);
    byModel[agent.model].subagents += 1;
  }
}

const peaks = agents.map((agent) => agent.peakContext).sort((a, b) => a - b);
const at = (share) => peaks[Math.min(peaks.length - 1, Math.floor(peaks.length * share))] ?? 0;
const running = [...slots].map(([slot, set]) => [slot, set.size]).sort((a, b) => b[1] - a[1]);
console.log(
  JSON.stringify({
    session,
    transcripts: files.length,
    totals,
    byModel,
    subagents: {
      count: agents.length,
      peakContext: { median: at(0.5), p90: at(0.9), max: peaks.at(-1) ?? 0 },
      // Run rule 3: at most four at once, and none spawns another.
      mostAtOnce: running[0] ? { slotUtc: running[0][0], running: running[0][1] } : null,
      slotsOverFour: running.filter(([, count]) => count > 4).length,
      agentCallsBySubagents: nested,
    },
    costliest: agents
      .sort((a, b) => b.cacheRead - a.cacheRead)
      .slice(0, top)
      .map(({ file, model, calls, peakContext, cacheRead, output, start, end, task }) => ({
        file,
        model,
        calls,
        peakContext,
        cacheRead,
        output,
        start,
        end,
        task,
      })),
  }),
);
