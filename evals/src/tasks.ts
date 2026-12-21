import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TASKS_DIR } from "./paths.js";
import { CATEGORIES, KIT_FILES, type Task } from "./types.js";

/** Why a task file is malformed, or `undefined`. */
export function validateTask(task: unknown, file = "task"): string | undefined {
  const t = task as Partial<Task> | null;
  if (typeof t !== "object" || t === null) return `${file}: not an object`;
  const need = (key: keyof Task, kind: string) =>
    typeof t[key] === kind ? undefined : `${file}: "${key}" must be a ${kind}`;
  const first = [need("id", "string"), need("prompt", "string"), need("entry", "string")].find(
    Boolean,
  );
  if (first) return first;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(t.id as string)) return `${file}: id must be kebab-case`;
  if (!(CATEGORIES as readonly string[]).includes(t.category as string))
    return `${file}: category must be one of ${CATEGORIES.join(", ")}`;
  if (!["react", "vue", "svelte", "elements"].includes(t.runtime as string))
    return `${file}: runtime must be react, vue, svelte or elements`;
  const context = t.context;
  if (!context || typeof context.mcp !== "boolean" || !Array.isArray(context.kit))
    return `${file}: context needs kit[] and mcp`;
  const bad = context.kit.filter((name) => !(KIT_FILES as readonly string[]).includes(name));
  if (bad.length > 0) return `${file}: unknown kit file ${bad.join(", ")}`;
  if (!t.acceptance || typeof t.acceptance !== "object") return `${file}: acceptance is missing`;
  if ((t.prompt as string).trim().length < 20) return `${file}: prompt is too short to be a task`;
  for (const rule of [...(t.acceptance.mustMatch ?? []), ...(t.acceptance.mustNotMatch ?? [])])
    try {
      new RegExp(rule.pattern, rule.flags);
    } catch {
      return `${file}: bad pattern ${rule.pattern}`;
    }
  return undefined;
}

/** Every task, sorted by id. A malformed file is an error naming the file. */
export function loadTasks(dir = TASKS_DIR): Task[] {
  const tasks: Task[] = [];
  for (const name of readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort()) {
    const parsed: unknown = JSON.parse(readFileSync(join(dir, name), "utf8"));
    const problem = validateTask(parsed, name);
    if (problem) throw new Error(problem);
    const task = parsed as Task;
    if (`${task.id}.json` !== name)
      throw new Error(`${name}: id "${task.id}" must match the file name`);
    tasks.push(task);
  }
  return tasks;
}

export const hasDir = (dir: string) => existsSync(dir);
