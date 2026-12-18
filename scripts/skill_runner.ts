import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "019",
  "slug": "web-browser-memory-leak-hunter",
  "title": "Hunting Detached DOM Nodes and Event Listener Memory Leaks",
  "description": "Diagnoses and eliminates browser memory leaks using Chrome DevTools Heap Snapshots, Allocation Timelines, detached DOM node analysis, and strict lifecycle cleanup patterns.",
  "category": "Frontend & Web Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Reproduction Steps",
      "detail": "User flow that triggers memory growth (e.g., switching tabs 10 times, opening/closing a modal, live streaming)."
    },
    {
      "field": "Suspect Components or Libraries",
      "detail": "Components using refs, portals, timers, global listeners, or imperative third-party SDKs."
    },
    {
      "field": "Memory Telemetry",
      "detail": "Observed JS heap growth trend or DevTools Heap Snapshot / Allocation Timeline findings."
    },
    {
      "field": "Framework & Environment",
      "detail": "React/Vue/Vanilla lifecycle hooks and whether React StrictMode double-mount is active in dev."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Reproduce and Measure Retention Baseline",
      "actions": [
        "Open Chrome DevTools Memory panel, click 'Collect garbage', take Snapshot 1, repeat the suspect open/close/navigate flow 5-10 times, collect garbage, and take Snapshot 2.",
        "Filter Snapshot 2 by 'Objects allocated between Snapshot 1 and Snapshot 2' and search for `Detached` DOM nodes."
      ]
    },
    {
      "stepTitle": "Trace Retainer Chains",
      "actions": [
        "Inspect the Retainers pane for leaked `Detached HTMLDivElement` or large arrays/closures to find the exact GC root (closure, global array, event listener, or console log).",
        "Check `getEventListeners(window)` and `getEventListeners(document)` in DevTools Console to spot orphaned handlers."
      ]
    },
    {
      "stepTitle": "Fix Teardown and Closure Leaks",
      "actions": [
        "Add `AbortController` cleanup to `window`/`document`/`EventTarget` listeners and call `.disconnect()` on `ResizeObserver`/`MutationObserver`/`IntersectionObserver`.",
        "Call imperative `.destroy()` / `.dispose()` on third-party chart, map, or editor instances and clear `ref.current = null`."
      ]
    },
    {
      "stepTitle": "Eliminate Unbounded Caches and Stale Closures",
      "actions": [
        "Cap in-memory logs, ring buffers, and message arrays to a fixed maximum length; convert DOM-keyed caches to `WeakMap`.",
        "Clear `setInterval` / `setTimeout` / `requestAnimationFrame` handles in `useEffect` cleanup."
      ]
    },
    {
      "stepTitle": "Verify Flat Heap Slope Post-Fix",
      "actions": [
        "Re-run the 10-cycle stress test in DevTools Performance Monitor ('JS heap size', 'DOM Nodes', 'Event Listeners').",
        "Confirm heap and node counts return to baseline after GC."
      ]
    }
  ],
  "rules": [
    "3-Snapshot Rule: compare Snapshot 3 against Snapshot 1 (filtered to allocations between 1 and 2) to eliminate one-time lazy-init noise.",
    "Listener Cleanup Rule: every `addEventListener` on `window`, `document`, or long-lived buses must pass `{ signal: controller.signal }` and abort on unmount.",
    "Bounded Buffer Rule: real-time UI streams must slice/cap retained history (e.g., max 500-1,000 items) rather than growing indefinitely."
  ],
  "pitfalls": [
    "Passing a new inline arrow function to `removeEventListener` that does not match the function reference passed to `addEventListener`.",
    "Leaving `console.log(largeObj)` in production code: DevTools retains logged object references in memory while open.",
    "Ignoring React StrictMode double-invocation warnings in development that expose missing `useEffect` cleanups."
  ],
  "checklist": [
    "Retainer-chain root cause summary from DevTools Heap Snapshot comparison.",
    "Deterministic cleanup handlers (`AbortController`, `.disconnect()`, `.destroy()`, timer cancellation).",
    "Bounded buffers or `WeakMap` replacements for unbounded caches.",
    "Verified flat memory/DOM-node baseline after repeated mount/unmount cycles."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
