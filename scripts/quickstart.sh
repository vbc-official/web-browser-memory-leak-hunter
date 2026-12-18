#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="019"
SKILL_SLUG="web-browser-memory-leak-hunter"
REPO_URL="https://github.com/vbc-official/web-browser-memory-leak-hunter.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Reproduction Steps" "User flow that triggers memory growth (e.g., switching tabs 10 times, opening/closing a modal, live streaming)."
  printf '  - %s: %s\n' "Suspect Components or Libraries" "Components using refs, portals, timers, global listeners, or imperative third-party SDKs."
  printf '  - %s: %s\n' "Memory Telemetry" "Observed JS heap growth trend or DevTools Heap Snapshot / Allocation Timeline findings."
  printf '  - %s: %s\n' "Framework & Environment" "React/Vue/Vanilla lifecycle hooks and whether React StrictMode double-mount is active in dev."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Retainer-chain root cause summary from DevTools Heap Snapshot comparison."
  printf '%s\n' "2. [ ] Deterministic cleanup handlers (`AbortController`, `.disconnect()`, `.destroy()`, timer cancellation)."
  printf '%s\n' "3. [ ] Bounded buffers or `WeakMap` replacements for unbounded caches."
  printf '%s\n' "4. [ ] Verified flat memory/DOM-node baseline after repeated mount/unmount cycles."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --playbook)
    printf 'Workflow Playbook for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. Reproduce and Measure Retention Baseline"
  printf '   - %s\n' "Open Chrome DevTools Memory panel, click 'Collect garbage', take Snapshot 1, repeat the suspect open/close/navigate flow 5-10 times, collect garbage, and take Snapshot 2."
  printf '   - %s\n' "Filter Snapshot 2 by 'Objects allocated between Snapshot 1 and Snapshot 2' and search for `Detached` DOM nodes."
  printf '%s\n' "2. Trace Retainer Chains"
  printf '   - %s\n' "Inspect the Retainers pane for leaked `Detached HTMLDivElement` or large arrays/closures to find the exact GC root (closure, global array, event listener, or console log)."
  printf '   - %s\n' "Check `getEventListeners(window)` and `getEventListeners(document)` in DevTools Console to spot orphaned handlers."
  printf '%s\n' "3. Fix Teardown and Closure Leaks"
  printf '   - %s\n' "Add `AbortController` cleanup to `window`/`document`/`EventTarget` listeners and call `.disconnect()` on `ResizeObserver`/`MutationObserver`/`IntersectionObserver`."
  printf '   - %s\n' "Call imperative `.destroy()` / `.dispose()` on third-party chart, map, or editor instances and clear `ref.current = null`."
  printf '%s\n' "4. Eliminate Unbounded Caches and Stale Closures"
  printf '   - %s\n' "Cap in-memory logs, ring buffers, and message arrays to a fixed maximum length; convert DOM-keyed caches to `WeakMap`."
  printf '   - %s\n' "Clear `setInterval` / `setTimeout` / `requestAnimationFrame` handles in `useEffect` cleanup."
  printf '%s\n' "5. Verify Flat Heap Slope Post-Fix"
  printf '   - %s\n' "Re-run the 10-cycle stress test in DevTools Performance Monitor ('JS heap size', 'DOM Nodes', 'Event Listeners')."
  printf '   - %s\n' "Confirm heap and node counts return to baseline after GC."
    printf '\nRules & Guardrails:\n'
  printf '  * %s\n' "3-Snapshot Rule: compare Snapshot 3 against Snapshot 1 (filtered to allocations between 1 and 2) to eliminate one-time lazy-init noise."
  printf '  * %s\n' "Listener Cleanup Rule: every `addEventListener` on `window`, `document`, or long-lived buses must pass `{ signal: controller.signal }` and abort on unmount."
  printf '  * %s\n' "Bounded Buffer Rule: real-time UI streams must slice/cap retained history (e.g., max 500-1,000 items) rather than growing indefinitely."
    ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
