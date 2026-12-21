// The sentinel `process-tree.mjs`'s `watchTree` starts: it outlives the process that watches a
// tree only to end what that process recorded, when that process is gone without having said it
// is done (`taskkill /F`, SIGKILL, a crash — nothing it could handle itself).
//
//   node tree-sentinel.mjs launch <socket> <state file> <watcher pid> <label> [<log file>]
//
// `launch` starts the sentinel proper (`watch`, same arguments) detached and exits, so the
// sentinel's parent is gone. The sentinel connects to the watcher's socket. "done" on it, or a
// closed connection with the record (the state file) already removed: a normal end, exit. A
// closed connection with the record still there: the watcher died; end every recorded process
// still alive with its recorded creation time, remove the record, exit. It never waits for
// anything else, so it does not outlive the watcher by more than one snapshot.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { connect } from "node:net";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { endProcesses, listProcesses, log, ours } from "./process-tree.mjs";

const [mode, address, state, watcher, label = "tree", logFile = ""] = process.argv.slice(2);
const who = `${label}:sentinel`;
const note = (fields) => log(logFile, who, fields);

if (mode === "launch") {
  spawn(process.execPath, [fileURLToPath(import.meta.url), "watch", ...process.argv.slice(3)], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  }).unref();
  process.exit(0);
}

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};

function finish(reason) {
  if (!existsSync(state)) {
    note({ event: "exit", reason: "the watcher ended normally" });
    process.exit(0);
  }
  let saved;
  try {
    saved = JSON.parse(readFileSync(state, "utf8"));
  } catch {
    note({ event: "exit", reason: "the record could not be read" });
    process.exit(0);
  }
  const ended = endProcesses(ours(listProcesses(), new Map(saved.recorded), saved.since));
  note({ event: "sweep", reason, recorded: saved.recorded.map(([pid]) => pid), ended });
  for (const path of [...(saved.remove ?? []), dirname(state)])
    rmSync(path, { recursive: true, force: true });
  process.exit(0);
}

note({ event: "watching", watcher: Number(watcher) });
let connected = false;
let done = false;
const socket = connect(address);
socket.on("connect", () => {
  connected = true;
});
socket.on("data", (chunk) => {
  if (String(chunk).includes("done")) done = true;
});
socket.on("error", () => {});
socket.on("close", () => {
  if (done) {
    note({ event: "exit", reason: "done" });
    process.exit(0);
  }
  if (connected || !alive(Number(watcher))) finish("the watcher is gone");
  // Not connected while the watcher lives (should not happen): watch its PID instead.
  setInterval(() => {
    if (!existsSync(state) || !alive(Number(watcher))) finish("the watcher is gone");
  }, 2000);
});
