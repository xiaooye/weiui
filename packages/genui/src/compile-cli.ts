#!/usr/bin/env node
import { run } from "./compile/cli";

process.exitCode = run(process.argv.slice(2));
