#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
