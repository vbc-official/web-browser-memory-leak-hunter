---
name: web-browser-memory-leak-hunter
description: >-
  Use when: Long-lived SPAs (dashboards, editors, trading/monitoring apps) growing steadily in JS heap size until the tab crashes. Diagnoses and eliminates browser memory leaks using Chrome DevTools Heap Snapshots, Allocation Timelines, detached DOM node analysis, and strict lifecycle cleanup patterns. Produces: Retainer-chain root cause summary from DevTools Heap Snapshot comparison. | Kích hoạt khi cần: Truy tìm Detached DOM Nodes và Rò rỉ Bộ nhớ Event Listener - Phát hiện và loại bỏ rò rỉ bộ nhớ trên trình duyệt bằng Chrome DevTools Heap Snapshots, Allocation Timelines, phân tích detached DOM node và mẫu dọn dẹp vòng đời chuẩn xác..
---

# Hunting Detached DOM Nodes and Event Listener Memory Leaks (Truy tìm Detached DOM Nodes và Rò rỉ Bộ nhớ Event Listener)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Frontend & Web Engineering | **Repository:** `vbc-official/web-browser-memory-leak-hunter`
> **VI Summary:** Phát hiện và loại bỏ rò rỉ bộ nhớ trên trình duyệt bằng Chrome DevTools Heap Snapshots, Allocation Timelines, phân tích detached DOM node và mẫu dọn dẹp vòng đời chuẩn xác.

## 1. When to Use / Khi nào kích hoạt
- Long-lived SPAs (dashboards, editors, trading/monitoring apps) growing steadily in JS heap size until the tab crashes.
- Detached DOM trees accumulating after opening and closing modals, drawers, charts, or switching routes.
- Global `window`/`document` event listeners, intervals, WebSockets, or observers surviving component unmount.
- Third-party imperative libraries (maps, rich-text editors, D3/Canvas) retaining references to unmounted DOM elements.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Always capture at least two Heap Snapshots (before action -> perform open/close cycle -> force GC -> after action) or use the '3-snapshot technique' to isolate retained objects.
- Every subscription, timer, `ResizeObserver`, `IntersectionObserver`, and `AbortController` registered on mount must have a deterministic teardown on unmount.
- Use `AbortController` (`signal`) with `addEventListener` so multiple listeners tear down in one `controller.abort()` call.
- Prefer `WeakMap` and `WeakSet` for caching metadata keyed by DOM nodes or transient object instances.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Reproduction Steps** | User flow that triggers memory growth (e.g., switching tabs 10 times, opening/closing a modal, live streaming). |
| **Suspect Components or Libraries** | Components using refs, portals, timers, global listeners, or imperative third-party SDKs. |
| **Memory Telemetry** | Observed JS heap growth trend or DevTools Heap Snapshot / Allocation Timeline findings. |
| **Framework & Environment** | React/Vue/Vanilla lifecycle hooks and whether React StrictMode double-mount is active in dev. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- 3-Snapshot Rule: compare Snapshot 3 against Snapshot 1 (filtered to allocations between 1 and 2) to eliminate one-time lazy-init noise.
- Listener Cleanup Rule: every `addEventListener` on `window`, `document`, or long-lived buses must pass `{ signal: controller.signal }` and abort on unmount.
- Bounded Buffer Rule: real-time UI streams must slice/cap retained history (e.g., max 500-1,000 items) rather than growing indefinitely.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Passing a new inline arrow function to `removeEventListener` that does not match the function reference passed to `addEventListener`.
- [!] Leaving `console.log(largeObj)` in production code: DevTools retains logged object references in memory while open.
- [!] Ignoring React StrictMode double-invocation warnings in development that expose missing `useEffect` cleanups.

### Verification Checklist
- [ ] Retainer-chain root cause summary from DevTools Heap Snapshot comparison.
- [ ] Deterministic cleanup handlers (`AbortController`, `.disconnect()`, `.destroy()`, timer cancellation).
- [ ] Bounded buffers or `WeakMap` replacements for unbounded caches.
- [ ] Verified flat memory/DOM-node baseline after repeated mount/unmount cycles.
