# Hunting Detached DOM Nodes and Event Listener Memory Leaks (Truy tìm Detached DOM Nodes và Rò rỉ Bộ nhớ Event Listener)

> **Category / Danh mục:** Frontend & Web Engineering | **Repository:** `vbc-official/web-browser-memory-leak-hunter` | **License:** MIT

- **EN:** Diagnoses and eliminates browser memory leaks using Chrome DevTools Heap Snapshots, Allocation Timelines, detached DOM node analysis, and strict lifecycle cleanup patterns.
- **VI:** **Truy tìm Detached DOM Nodes và Rò rỉ Bộ nhớ Event Listener** - Phát hiện và loại bỏ rò rỉ bộ nhớ trên trình duyệt bằng Chrome DevTools Heap Snapshots, Allocation Timelines, phân tích detached DOM node và mẫu dọn dẹp vòng đời chuẩn xác.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Hunting Detached DOM Nodes and Event Listener Memory Leaks** (**Truy tìm Detached DOM Nodes và Rò rỉ Bộ nhớ Event Listener**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Long-lived SPAs (dashboards, editors, trading/monitoring apps) growing steadily in JS heap size until the tab crashes.
- Detached DOM trees accumulating after opening and closing modals, drawers, charts, or switching routes.
- Global `window`/`document` event listeners, intervals, WebSockets, or observers surviving component unmount.
- Third-party imperative libraries (maps, rich-text editors, D3/Canvas) retaining references to unmounted DOM elements.

**Sample Prompts (EN / VI):**
- *"Use `web-browser-memory-leak-hunter` to execute Hunting Detached DOM Nodes and Event Listener Memory Leaks for my current project."*
- *"Áp dụng skill `web-browser-memory-leak-hunter` (Truy tìm Detached DOM Nodes và Rò rỉ Bộ nhớ Event Listener) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Hunting Detached DOM Nodes and Event Listener Memory Leaks."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Always capture at least two Heap Snapshots (before action -> perform open/close cycle -> force GC -> after action) or use the '3-snapshot technique' to isolate retained objects.
- Every subscription, timer, `ResizeObserver`, `IntersectionObserver`, and `AbortController` registered on mount must have a deterministic teardown on unmount.
- Use `AbortController` (`signal`) with `addEventListener` so multiple listeners tear down in one `controller.abort()` call.
- Prefer `WeakMap` and `WeakSet` for caching metadata keyed by DOM nodes or transient object instances.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Reproduction Steps** | User flow that triggers memory growth (e.g., switching tabs 10 times, opening/closing a modal, live streaming). |
| **Suspect Components or Libraries** | Components using refs, portals, timers, global listeners, or imperative third-party SDKs. |
| **Memory Telemetry** | Observed JS heap growth trend or DevTools Heap Snapshot / Allocation Timeline findings. |
| **Framework & Environment** | React/Vue/Vanilla lifecycle hooks and whether React StrictMode double-mount is active in dev. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Reproduction Steps": "<User flow that triggers memory growth (e.g., swi>",
  "Suspect Components or Libraries": "<Components using refs, portals, timers, global l>",
  "Memory Telemetry": "<Observed JS heap growth trend or DevTools Heap S>",
  "Framework & Environment": "<React/Vue/Vanilla lifecycle hooks and whether Re>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Reproduce and Measure Retention Baseline
  - Open Chrome DevTools Memory panel, click 'Collect garbage', take Snapshot 1, repeat the suspect open/close/navigate flow 5-10 times, collect garbage, and take Snapshot 2.
  - Filter Snapshot 2 by 'Objects allocated between Snapshot 1 and Snapshot 2' and search for `Detached` DOM nodes.

### Step 2: Trace Retainer Chains
  - Inspect the Retainers pane for leaked `Detached HTMLDivElement` or large arrays/closures to find the exact GC root (closure, global array, event listener, or console log).
  - Check `getEventListeners(window)` and `getEventListeners(document)` in DevTools Console to spot orphaned handlers.

### Step 3: Fix Teardown and Closure Leaks
  - Add `AbortController` cleanup to `window`/`document`/`EventTarget` listeners and call `.disconnect()` on `ResizeObserver`/`MutationObserver`/`IntersectionObserver`.
  - Call imperative `.destroy()` / `.dispose()` on third-party chart, map, or editor instances and clear `ref.current = null`.

### Step 4: Eliminate Unbounded Caches and Stale Closures
  - Cap in-memory logs, ring buffers, and message arrays to a fixed maximum length; convert DOM-keyed caches to `WeakMap`.
  - Clear `setInterval` / `setTimeout` / `requestAnimationFrame` handles in `useEffect` cleanup.

### Step 5: Verify Flat Heap Slope Post-Fix
  - Re-run the 10-cycle stress test in DevTools Performance Monitor ('JS heap size', 'DOM Nodes', 'Event Listeners').
  - Confirm heap and node counts return to baseline after GC.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- 3-Snapshot Rule: compare Snapshot 3 against Snapshot 1 (filtered to allocations between 1 and 2) to eliminate one-time lazy-init noise.
- Listener Cleanup Rule: every `addEventListener` on `window`, `document`, or long-lived buses must pass `{ signal: controller.signal }` and abort on unmount.
- Bounded Buffer Rule: real-time UI streams must slice/cap retained history (e.g., max 500-1,000 items) rather than growing indefinitely.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Passing a new inline arrow function to `removeEventListener` that does not match the function reference passed to `addEventListener`.
- [!] Leaving `console.log(largeObj)` in production code: DevTools retains logged object references in memory while open.
- [!] Ignoring React StrictMode double-invocation warnings in development that expose missing `useEffect` cleanups.

### Verification Checklist
- [ ] Retainer-chain root cause summary from DevTools Heap Snapshot comparison.
- [ ] Deterministic cleanup handlers (`AbortController`, `.disconnect()`, `.destroy()`, timer cancellation).
- [ ] Bounded buffers or `WeakMap` replacements for unbounded caches.
- [ ] Verified flat memory/DOM-node baseline after repeated mount/unmount cycles.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/web-browser-memory-leak-hunter.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\web-browser-memory-leak-hunter` (Windows) or `~/.gemini/config/plugins/web-browser-memory-leak-hunter` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/web-browser-memory-leak-hunter/` into `.agents/skills/web-browser-memory-leak-hunter` or `.claude/skills/web-browser-memory-leak-hunter`.

### Repository Layout / Cấu trúc tệp
```text
web-browser-memory-leak-hunter/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/web-browser-memory-leak-hunter/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
