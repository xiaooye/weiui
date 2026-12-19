// The processes one run started, recorded by PID and creation time, and ended by PID — never by
// name, command line or path: other sessions on the same machine run the same node and the same
// Playwright browsers, and are not ours to end.
//
// `watchTree(pid)` records, every few seconds, the process `pid` and all its descendants. A
// process whose parent has died (an orphan, which `taskkill /T` and a process group no longer
// reach) stays recorded, and so do its own children. `sweep()` ends every recorded process that is
// still alive with the creation time it was recorded with (a PID can be reused). A detached
// sentinel (`tree-sentinel.mjs`) holds the record too: when the watching process is gone without
// saying it is done — killed with `taskkill /F` or SIGKILL, which no handler sees — the sentinel
// sweeps, then exits. On a normal end `close()` sweeps and tells the sentinel to exit.
//
// A descendant is a process whose parent PID is in the tree and which was created no earlier than
// that parent and than the watch: a reused parent PID cannot pull a stranger in.
import { execFile, spawn, spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const windows = process.platform === "win32";
const here = dirname(fileURLToPath(import.meta.url));
/** Seconds between two records: a snapshot costs ~0.3 s on Windows (PowerShell, CIM). */
const EVERY = windows ? 3000 : 2000;
/** Creation times are whole seconds on POSIX (`ps -o lstart`); allow for it. */
const SLACK = 2000;

const SNAPSHOT_WINDOWS = [
  "-NoProfile",
  "-NonInteractive",
  "-Command",
  'Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CreationDate | ForEach-Object { $t = 0; if ($_.CreationDate) { $t = ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() }; "$($_.ProcessId) $($_.ParentProcessId) $t" }',
];
const SNAPSHOT_POSIX = ["-A", "-o", "pid=", "-o", "ppid=", "-o", "lstart="];

/** `pid → { ppid, created }` (created: milliseconds since the epoch) from a snapshot's text. */
function parse(text) {
  const table = new Map();
  for (const line of text.split("\n")) {
    const [pid, ppid, ...rest] = line.trim().split(/\s+/);
    if (!/^\d+$/.test(pid ?? "") || !/^\d+$/.test(ppid ?? "")) continue;
    const created = windows ? Number(rest[0]) : Date.parse(rest.join(" "));
    if (Number.isFinite(created)) table.set(Number(pid), { ppid: Number(ppid), created });
  }
  return table;
}

const snapshotCommand = () => (windows ? ["powershell", SNAPSHOT_WINDOWS] : ["ps", SNAPSHOT_POSIX]);
const snapshotOptions = {
  encoding: "utf8",
  windowsHide: true,
  env: { ...process.env, LC_ALL: "C" },
};

/** Every process on the machine, now. Empty when the snapshot could not be taken. */
export function listProcesses() {
  const [command, args] = snapshotCommand();
  const result = spawnSync(command, args, { ...snapshotOptions, maxBuffer: 64 * 1024 * 1024 });
  return parse(result.stdout ?? "");
}

function listProcessesLater() {
  const [command, args] = snapshotCommand();
  return new Promise((resolve) =>
    execFile(command, args, { ...snapshotOptions, maxBuffer: 64 * 1024 * 1024 }, (_, stdout) =>
      resolve(parse(stdout ?? "")),
    ),
  );
}

/**
 * The processes of `table` that are ours: each recorded one still alive with its recorded creation
 * time (`null`: any created since `since`), and all their descendants. `pid → created`.
 */
export function ours(table, recorded, since) {
  const children = new Map();
  for (const [pid, { ppid }] of table) children.set(ppid, [...(children.get(ppid) ?? []), pid]);
  const found = new Map();
  const queue = [];
  for (const [pid, created] of recorded) {
    const now = table.get(pid);
    if (now === undefined) continue;
    if (created === null ? now.created >= since - SLACK : now.created === created) queue.push(pid);
  }
  for (let pid = queue.pop(); pid !== undefined; pid = queue.pop()) {
    if (found.has(pid)) continue;
    const { created } = table.get(pid);
    found.set(pid, created);
    for (const child of children.get(pid) ?? []) {
      const born = table.get(child).created;
      if (child !== pid && born >= created && born >= since - SLACK) queue.push(child);
    }
  }
  return found;
}

/** Ends `processes` (`pid → created`) by PID, oldest first so a parent cannot start another. */
export function endProcesses(processes) {
  const ended = [];
  for (const [pid] of [...processes].sort((a, b) => a[1] - b[1])) {
    if (pid === process.pid) continue;
    try {
      process.kill(pid, "SIGKILL");
      ended.push(pid);
    } catch {
      // Gone between the snapshot and now.
    }
  }
  return ended;
}

/** One JSON line to `file`, when given (the guard's `--log=`): what ran and what ended, by PID. */
export function log(file, who, fields) {
  if (!file) return;
  try {
    appendFileSync(
      file,
      `${JSON.stringify({ at: Date.now(), who, pid: process.pid, ...fields })}\n`,
    );
  } catch {
    // A log is a help for checking, never a reason to fail.
  }
}

/**
 * Watches the tree of `root` (a PID this process just started). Call right after starting it.
 * `sweep()` ends what is left of it now; `close()` stops watching, sweeps and lets the sentinel go.
 * `remove`: scratch paths of the caller that the sentinel deletes too if it has to clean up;
 * `logFile`: where `log` writes, for this process and the sentinel.
 */
export function watchTree(root, { label = "tree", remove = [], logFile = "" } = {}) {
  const since = Date.now();
  let busy = false;
  let closed = false;
  const recorded = new Map([[root, null]]);
  const scratch = mkdtempSync(join(tmpdir(), "wui-tree-"));
  const state = join(scratch, "state.json");
  const save = () => {
    try {
      writeFileSync(
        `${state}.tmp`,
        JSON.stringify({ root, since, recorded: [...recorded], remove }),
      );
      renameSync(`${state}.tmp`, state);
    } catch {
      // The next record writes it again.
    }
  };
  save();

  // The sentinel connects to this socket. The operating system closes the connection when this
  // process ends, however it ends: that is how the sentinel learns it is gone. Neither the
  // socket nor the connection keeps this process alive.
  const address = windows
    ? `\\\\.\\pipe\\wui-tree-${process.pid}-${scratch.slice(-6)}`
    : join(scratch, "sentinel.sock");
  const connections = new Set();
  const server = createServer((socket) => {
    socket.unref();
    socket.on("error", () => {});
    connections.add(socket);
  });
  server.on("error", () => {});
  // Started once the socket listens, through a launcher that exits at once: the sentinel's
  // parent is then gone, so `taskkill /T` on this process does not reach it; detached, so a
  // signal to this process group (Ctrl+C, a terminal closing) does not either.
  server.listen(address, () => {
    if (closed) return;
    const launcher = spawn(
      process.execPath,
      [join(here, "tree-sentinel.mjs"), "launch", address, state, `${process.pid}`, label, logFile],
      { detached: true, stdio: "ignore", windowsHide: true },
    );
    launcher.unref();
    log(logFile, label, { event: "watch", root, launcher: launcher.pid });
  });
  server.unref();

  const take = (table) => {
    for (const [pid, created] of ours(table, recorded, since)) recorded.set(pid, created);
    save();
  };
  const timer = setInterval(async () => {
    if (busy || closed) return;
    busy = true;
    const table = await listProcessesLater();
    if (!closed && table.size > 0) take(table);
    busy = false;
  }, EVERY);
  timer.unref();

  function sweep() {
    const table = listProcesses();
    if (table.size === 0) return [];
    take(table);
    const ended = endProcesses(ours(table, recorded, since));
    log(logFile, label, { event: "sweep", recorded: [...recorded.keys()], ended });
    return ended;
  }
  function close() {
    if (closed) return [];
    const ended = sweep();
    closed = true;
    clearInterval(timer);
    // The record goes first: a sentinel that finds none has nothing to do and exits.
    rmSync(scratch, { recursive: true, force: true });
    for (const socket of connections) socket.end("done\n");
    server.close();
    return ended;
  }
  return { sweep, close, recorded };
}
