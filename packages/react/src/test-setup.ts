import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { configureDiagnostics } from "@weiui/core";
import { afterEach } from "vitest";

// Many fixtures here are bare on purpose (an unlabeled input to look at its attributes): their
// own usage is the mistake the diagnostics report. The diagnostics' own tests turn them on.
configureDiagnostics({ silence: true });

afterEach(cleanup);
