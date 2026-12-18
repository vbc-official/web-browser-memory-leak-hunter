#!/usr/bin/env python3
"""Python runner and input validator for web-browser-memory-leak-hunter."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
