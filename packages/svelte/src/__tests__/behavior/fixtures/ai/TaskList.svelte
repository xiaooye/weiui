<script lang="ts">
import type { Task } from "@weiui/core/ai";
import { AiProvider, TaskList } from "../../../../ai.ts";

const TASKS: readonly Task[] = [
  { id: "read", title: "Read the files", status: "done" },
  {
    id: "write",
    title: "Write the fix",
    status: "in-progress",
    children: [
      { id: "parser", title: "Parser", status: "done" },
      { id: "tests", title: "Tests", status: "pending" },
    ],
  },
  { id: "pr", title: "Open a pull request", status: "pending" },
];

function mapTasks(list: readonly Task[], change: (task: Task) => Task): Task[] {
  return list.map((task) => {
    const changed = change(task);
    return task.children === undefined
      ? changed
      : { ...changed, children: mapTasks(task.children, change) };
  });
}

let tasks: readonly Task[] = $state(TASKS);
const failTests = () => {
  tasks = mapTasks(tasks, (task) => (task.id === "tests" ? { ...task, status: "failed" } : task));
};
const finish = () => {
  tasks = mapTasks(tasks, (task) =>
    task.status === "failed" ? task : { ...task, status: "done" },
  );
};
</script>

<AiProvider>
  <TaskList {tasks} />
  <button type="button" onclick={failTests}>Fail tests</button>
  <button type="button" onclick={finish}>Finish plan</button>
</AiProvider>
