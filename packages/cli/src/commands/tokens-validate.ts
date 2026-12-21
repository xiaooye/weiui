import { execFileSync } from "node:child_process";
import { Command } from "commander";

export const tokensValidateCommand = new Command("validate")
  .description("Validate theme contrast targets in the WeiUI workspace")
  .action(() => {
    console.log("Validating token contrast...");
    try {
      execFileSync("pnpm", ["--filter", "@weiui/tokens", "validate"], { stdio: "inherit" });
    } catch {
      process.exit(1);
    }
  });
