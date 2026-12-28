# PLOIT AI — Product Vision & Development Roadmap

**Status:** Draft v1 — based on a first-pass repository audit  
**Target platforms:** iOS and Android  
**Product direction:** Local-first AI assistant, with a future premium Agentic Mode

## 1. Product vision

PLOIT AI will become an independent mobile AI product built on the existing PocketPal AI codebase. The product must have its own user experience, identity, model catalogue, release process and feature roadmap.

Core principles:
- Local-first inference: run supported models on the user's device whenever possible.
- Privacy by design: explain clearly whenever a feature sends data off-device.
- Device-aware performance: select safe model/context defaults based on available memory, thermal state and hardware capabilities.
- Durable conversations: preserve full chat history while managing the smaller context window sent to a model.
- Extensible architecture: add capabilities without creating parallel stores or fragile feature-specific systems.
- Cross-platform parity: define and test expected behavior on both iOS and Android.
- Honest model provenance: customize user-facing display labels, but retain source, author, model ID, revision and license metadata internally. Preserve any attribution required by the model's license.

## 2. First-pass repository findings

The repository already contains substantial capabilities. The first strategy should be to audit, retain and improve these capabilities—not rewrite the inference stack without evidence.

### Existing foundations observed
- React Native 0.87.1, React 19.2.3, TypeScript 5.9.3.
- Local GGUF inference through llama.rn / llama.cpp.
- Device rules, memory estimation, model loading/release and hardware acceleration paths.
- Hugging Face model discovery and downloads.
- WatermelonDB / SQLite persistence for chat sessions and messages.
- Lazy loading of chat messages when opening a session.
- AgentRunner and a tool/talent execution loop.
- On-device voice input via whisper.rn, text-to-speech integrations, and multimodal/vision-related dependencies.
- CI scripts for lint, typecheck, unit tests and Android build/payload checks.

### Confirmed PLOIT branding gaps
The current app still contains PocketPal identifiers in user-facing and platform configuration:
- app.json: name and displayName are PocketPal.
- package.json: package name is PocketPal.
- Android: app label is PocketPal; applicationId is com.pocketpalai; Gradle root project is PocketPal.
- iOS: CFBundleDisplayName is PocketPal; URL scheme is pocketpal; Xcode target/workspace naming remains PocketPal.
- iOS launch storyboard visibly contains “PocketPal” and “LLM Ventures”.
- Database name is pocketpalai.
- README contains PocketPal website, store links, upstream badges and PocketPal feature descriptions.
- Existing app icon assets are PocketPal assets.

Do not change application IDs or URL schemes until the product's distribution strategy is confirmed. If this is a new store listing, choose new stable identifiers before first public release. If an existing listing must be updated, changing identifiers can break app updates and deep links.

### Chat behavior: important distinction
The database schema stores chat sessions and messages; the session store lazy-loads messages when a conversation is opened. Therefore, the observed code does not establish that the database imposes a small fixed number of chat turns.

The model context is a separate limit. The current default context configuration sets n_ctx to 2048, and the code already contains context-full snapshots and warning/banner state. The AgentRunner's default maxTurns=5 limits tool-use iterations within one assistant response; it is not a five-message conversation limit.

The reported “one chat cannot handle many conversations” issue must be reproduced and traced through message selection, prompt construction, token budgeting, model context capacity, persistence and UI rendering before changing it. The desired design is full durable history + explicit context-window management (recent turns, summaries, optional retrieval), not sending every historical token to every model call.

### Legal / attribution constraint
The repository's LICENSE is MIT and requires the copyright notice and permission notice to remain in copies or substantial portions of the software. Do not remove required open-source notices. Hiding model author names in the normal catalogue UI must not erase internal provenance or license-required attribution.

### CI observation
A previously inspected workflow run passed the build-and-test and Android jobs, while the iOS job was cancelled. This is not proof of an iOS source-code failure. Re-run and diagnose iOS CI on a controlled branch before release claims.

## 3. Development rules

1. Work from a feature branch based on the latest main.
2. One logical change per branch / pull request.
3. Never commit unreviewed experiments directly to main.
4. Before PR: run `yarn lint`, `yarn typecheck`, and `yarn test`.
5. Verify each change on at least one real device or simulator/emulator; cross-platform-impacting changes must be checked on both platforms before release.
6. For visible UI changes, attach screenshots or a recording to the PR.
7. Preserve existing user data and write database migrations for schema changes.
8. Keep secrets out of source control. Treat all build-time environment variables as shipped in the app bundle unless they are explicitly server-side secrets.
9. Maintain a feature inventory: retain, redesign, replace or remove each inherited feature with a reason.
10. Do not claim tests or security reviews that were not actually run.

## 4. Roadmap and acceptance criteria

### M0 — Audit and product decisions (now)
- [ ] Complete source tree and architecture inventory.
- [ ] Map screens, navigation, stores, repositories, services and native modules.
- [ ] Trace chat send/replay/context construction and reproduce the long-chat issue.
- [ ] Trace model metadata from Hugging Face/local file to every user-facing model surface.
- [ ] Inventory all PocketPal branding, URLs, IDs, native targets, permissions and signing configuration.
- [ ] Review licenses and notices for the app and bundled/downloaded model catalogue.
- [ ] Establish baseline lint, typecheck, unit-test, Android build and iOS build results.
- [ ] Record inherited features as keep / redesign / replace / remove.
- **Exit:** an evidence-backed architecture map, bug reproduction, risk register and prioritized backlog.

### M1 — PLOIT identity and app shell
- [ ] Finalize product name treatment, logo, icon, typography, color tokens and design system.
- [ ] Replace user-visible PocketPal branding in app name, splash, onboarding, navigation, settings and about screens.
- [ ] Replace public links, support links, README and release metadata with PLOIT-owned destinations when available.
- [ ] Decide Android applicationId, iOS bundle identifier, URL scheme and package/target naming before public release.
- [ ] Replace legacy database name only through a tested migration/compatibility plan; do not strand existing local data.
- **Exit:** clean first-launch experience with no unintended PocketPal/LLM Ventures UI branding; both platforms install and launch.

### M2 — Reliable conversation core
- [ ] Reproduce and fix the reported short-chat / turn-limit behavior.
- [ ] Preserve complete conversation history in local storage.
- [ ] Add token-aware context budgeting based on the active model's actual context capacity.
- [ ] Add rolling summaries / compacted history with user-visible controls and safe fallbacks.
- [ ] Preserve system prompts, tool-call pairs, multimodal attachments and message ordering during compaction.
- [ ] Add tests for 1, 10, 25, 50+ turn conversations, app restart, model switch, interrupted generation and context overflow.
- [ ] Ensure context-full errors explain what happened and offer a recovery path.
- [ ] Verify chat export/import and database migration compatibility.
- **Exit:** long chats remain readable and durable; the model receives valid, bounded context without orphaned tool calls or silent history loss.

### M3 — Model catalogue and identity layer
- [ ] Define a PLOIT display-name policy and optional curated model catalogue.
- [ ] Separate displayName from canonical model ID, repository, author, revision, quantization and license.
- [ ] Hide author/source labels in ordinary catalogue surfaces where appropriate, while retaining provenance in model details/legal information.
- [ ] Add curated recommendations by device tier, RAM headroom, model size, context size and supported capabilities.
- [ ] Improve download resume, checksum/integrity verification, cancellation, storage cleanup and failure recovery.
- [ ] Test local file imports and Hugging Face model discovery.
- **Exit:** model identity is consistent across catalogue, downloaded list, active model, chat header, logs and export; provenance remains recoverable.

### M4 — On-device engine and device safety
- [ ] Benchmark representative low-, mid- and high-memory iPhones and Android devices.
- [ ] Validate memory estimates against real peak resident memory for model load, prompt processing and generation.
- [ ] Set safe context, batch, thread and GPU-offload defaults per device class.
- [ ] Handle low-memory warnings, OS memory pressure, thermal throttling, backgrounding and interrupted loads.
- [ ] Test CPU fallback and supported GPU/NPU paths without assuming every chipset exposes the same backend.
- [ ] Add performance telemetry that is opt-in and excludes prompts and conversation content.
- **Exit:** documented device support tiers and stable inference behavior under memory pressure.

### M5 — PLOIT assistant experience
- [ ] Improve onboarding and first-model success path.
- [ ] Chat UX: edit, regenerate, stop, copy, search, pin, rename, delete and export.
- [ ] Voice input and spoken responses with clear local/remote processing disclosures.
- [ ] Document and image input with capability checks and clear unsupported-model messaging.
- [ ] Personal memory with explicit user controls, inspect/edit/delete and local-first storage.
- [ ] Accessibility, localization quality and Bengali-first experience.
- **Exit:** coherent core assistant experience with clear privacy and capability boundaries.

### M6 — Agentic Mode (future premium)
- [ ] Define agent product scope separately from ordinary chat.
- [ ] Build a permissioned tool registry and explicit approval gates for sensitive actions.
- [ ] Add task planning, bounded execution, cancellation, progress, retries and audit history.
- [ ] Add sandboxing / allowlists and prevent untrusted model output from directly invoking privileged operations.
- [ ] Decide which tasks run fully on-device and which require a remote service.
- [ ] Design subscription, entitlements, usage limits, restore purchases and graceful offline behavior.
- **Exit:** users can understand and approve what an agent will do; tasks are bounded, auditable and safely cancellable.

### M7 — Security, privacy and release readiness
- [ ] Threat-model local files, imported models, prompt injection, tool execution, deep links and remote endpoints.
- [ ] Audit permissions, secrets, network calls, analytics, crash reports and third-party SDK behavior.
- [ ] Review dependency vulnerabilities and licenses.
- [ ] Add regression, migration, device matrix and release smoke tests.
- [ ] Prepare privacy disclosures, store screenshots, support channel, release notes and incident response process.
- **Exit:** reproducible release builds, tested data migration, documented privacy behavior and store submission readiness.

## 5. Priority order for the first release

P0:
1. M0 audit and establish reproducible builds.
2. M1 essential PLOIT branding and stable app identity.
3. M2 reliable chat history and context handling.
4. M3 model catalogue identity and download reliability.
5. M4 safe local inference on supported iOS and Android devices.

P1:
- Onboarding polish, voice, image/document workflows, accessibility, memory, chat search/export.

Future:
- Premium Agentic Mode, advanced multi-agent workflows and subscription monetization.

## 6. Open product decisions

These decisions should be resolved before irreversible store/native changes:
- Is the first public PLOIT release a brand-new App Store / Play Store listing, or an update to an existing PocketPal-derived listing?
- Which minimum iOS and Android versions will be supported?
- Is the first release fully offline/local-only, or will optional remote model endpoints remain?
- Will the initial model catalogue be curated by PLOIT, allow arbitrary Hugging Face search, or support both?
- Which model licenses and attribution requirements are acceptable for the catalogue?
- Which features are free at launch, and what exactly belongs in future Agentic Mode?

## 7. Current audit limitations

This is a first-pass inspection of selected source files and configuration. It is not yet a complete source-code review, a successful local build, a security audit, a dependency vulnerability scan, or a reproduced diagnosis of the user's chat issue. Those are explicit M0 tasks.


## 8. User-reported long-chat failure — evidence and engineering plan

### User evidence
A user-provided iPhone screenshot shows a conversation using the local model **Ternary Bonsai 2 4B**. After only a few large messages, the UI reports “The conversation ran out of room” at 100% and offers “More room”, “New chat” and “Dismiss”. This is the first confirmed reproduction description; exact model file/revision, actual context setting and device memory are not yet captured.

### Code-path findings from the current main branch
- `src/utils/contextInitParamsVersions.ts` sets the default `n_ctx` to **2048** in both `createContextInitParams` and `createDefaultContextInitParams`.
- `src/hooks/useChatSession.ts` builds each request from the entire `currentSessionMessages` array using `convertToChatMessages`, then appends the new user message and system prompts. There is no visible rolling-history/token-budget compaction step in this request assembly path.
- The same hook recognizes native “Context is full” errors and reports the full-context banner. This matches the screenshot.
- `src/utils/completionSettingsVersions.ts` defaults `n_predict` to -1 (unlimited output), but this is a generation limit, not the context-window size.
- `src/services/agent/AgentRunner.ts` has `DEFAULT_MAX_TURNS = 5`; this caps tool-use iterations within one assistant response and is not the user's chat message limit.
- `src/store/ChatSessionStore.ts` persists messages and lazy-loads a session's messages when it is opened. This supports the conclusion that the immediate screenshot is a context-window exhaustion issue, not evidence of a hard 2–3-message database limit.
- The error-handling comment in `useChatSession.ts` explicitly says prompt-processing overflow occurs with `ctx_shift` off (llama.rn default). We must verify the actual runtime context parameters before relying on automatic context shifting.

### Diagnosis
The strongest code-supported explanation is a small default local context (2048 tokens) combined with sending the full converted conversation history on every request. Large code blocks consume that budget quickly. The screenshot does not prove the model's actual loaded context length; a user-selected setting, model capability or persisted context configuration may differ.

### Required fix — do not simply raise n_ctx globally
Increasing context length can significantly increase KV-cache memory and may cause out-of-memory crashes on phones. The fix must be device- and model-aware.

Implementation sequence:
1. Capture active model canonical ID/revision, loaded `effectiveContextLength`, context init parameters, device memory tier, and a sanitized token-usage snapshot (never log prompt contents).
2. Reproduce with the user's model and a controlled test fixture containing 2–3 long turns; record the exact overflow path.
3. Add a context-budget planner before request submission. Budget system prompts, tool schemas, multimodal payload cost, reserved output tokens and a safety margin.
4. Preserve the full original conversation in WatermelonDB. Build a separate bounded inference context from: system instructions + a rolling summary of older turns + the most recent complete turns + the current user message.
5. Summarize only complete old conversational turns. Preserve tool-call / tool-result pairs, image references, system instructions, and user-authored facts. Never cut JSON/tool-call payloads or split a turn in the middle.
6. Persist summary state/version per conversation, support regeneration after edits/deletes, and provide a transparent “conversation memory” control so users can inspect/reset the summary.
7. Add a recovery flow when a single current message is itself too large: explain the limit, preserve the draft, offer a larger safe context only if memory estimation approves, or offer a compact/retry action.
8. Test on both iOS and Android across multiple device-memory tiers and model context sizes. Verify no data loss after app restart, model switch, edit/regenerate, interrupted generation, tool calls and multimodal messages.

### Acceptance criteria
- A chat can contain 50+ stored turns without losing earlier messages.
- The request builder never exceeds the computed safe prompt budget.
- Recent turns remain verbatim; older turns are represented by a versioned summary when needed.
- No dangling tool call or missing tool result is introduced by compaction.
- The user's unsent draft and original history survive context-full recovery.
- Context sizing is constrained by measured device memory; no unsafe global n_ctx increase.
- Unit tests cover short chats, long text/code messages, tool loops, image turns, edits/deletes, summary refresh, and context overflow.
- iOS and Android real-device validation is recorded before release.

### Files to inspect/change during implementation
- `src/hooks/useChatSession.ts` — request construction and preflight budget hook.
- `src/utils/chat.ts` — conversion and safe turn grouping.
- `src/utils/contextInitParamsVersions.ts` — context defaults/migrations only after memory benchmarks.
- `src/store/ChatSessionStore.ts` and `src/repositories/ChatSessionRepository.ts` — persisted conversation summary metadata and edit/delete invalidation.
- `src/database/schema.ts` / `src/database/migrations.ts` — only if persisted summary columns/tables are needed.
- Related tests under `src/hooks/__tests__`, `src/utils/__tests__`, and repository tests.

**Status:** Root cause strongly narrowed to prompt context exhaustion; no production code fix has been committed yet. The fix remains a P0 engineering task pending runtime reproduction, token-budget design and device-memory validation.


## 8. User-reported long-chat issue — screenshot evidence (2026-12-28)

The user reports that only 2–3 large messages can be exchanged before the chat is blocked. The supplied iPhone screenshot shows:
- “The conversation ran out of room. Start a new chat or increase the context size.”
- Context usage displayed at 100%.
- Actions offered: “More room”, “New chat”, “Dismiss”.
- The active model label shown in the screenshot is “Ternary Bonsai 2 4B”.

This confirms a context-capacity exhaustion symptom in the UI. It does not, by itself, prove whether the root cause is the configured context size, prompt/template overhead, token counting mismatch, duplicated system/history content, a large code block, or incorrect context-reset behavior.

### Required investigation
1. Reproduce on the same model if available, recording the exact model file/revision, quantization, configured context size, app version and device.
2. Trace the complete path from composer submit -> message persistence -> prompt/message serialization -> tokenizer/token estimate -> context capacity check -> inference call -> context-full UI.
3. Compare estimated prompt tokens with llama.cpp tokenizer / inference-reported prompt tokens. Do not rely on character count.
4. Inspect whether system prompt, chat template, tool definitions, reasoning content, attachments or previous assistant output are duplicated or included unnecessarily.
5. Check whether the context is incorrectly retained across turns or a KV/context cache is not updated/reset as intended.
6. Confirm whether “More room” actually increases n_ctx, whether the selected model/context combination supports it, and whether memory headroom is checked before allocating.
7. Add regression fixtures for long Bengali and English messages, large code blocks, alternating long user/assistant turns, tool calls, model changes, app restart and context-full recovery.

### Target design
- Persist the complete transcript locally; never silently delete old messages.
- Keep a model-specific context budget that includes system prompt, chat template, tool schemas, attachments and output reserve.
- Build a compact prompt from: system instructions + relevant conversation summary + retrieved older turns when useful + recent verbatim turns + current user message.
- Summarize older turns only when needed; preserve names, decisions, constraints, unresolved tasks and important facts. Keep original messages available to the user.
- Use token-aware truncation/compaction at message boundaries; never cut serialized tool-call/result pairs in half.
- Provide a user-visible context status and recovery controls: compact history, increase context if device-safe, switch to a smaller model, or start a new chat while retaining the previous transcript.
- Treat context size as model- and device-dependent. A larger n_ctx consumes additional memory and may reduce performance or cause OS termination; do not simply set an arbitrarily huge value.
- Do not promise literally unlimited model context. The product goal is long-running conversations with durable full history and transparent context management.

### Acceptance criteria
- A long chat with at least 25 substantial turns can continue through multiple compaction cycles without losing the visible transcript.
- Bengali, English and code-heavy conversations are covered by automated regression tests.
- After app restart, all messages remain available and the conversation can continue.
- Context compaction does not corrupt tool calls, attachment references, message order or model switching.
- When a device cannot safely allocate more context, the app gives a useful alternative instead of repeatedly failing.
- The screenshot's 100% context-full state is reproducible in a test and the recovery action is verified.

**Priority:** P0 — investigate and fix before the first public PLOIT AI release.


## 9. Upstream PocketPal user-report research (2026-12-28)

Public upstream reports confirm this is a known, recurring PocketPal limitation—not an isolated symptom from the user's screenshot.

### Relevant upstream reports and implementation
- [Issue #371 — “Completion failed: Context is full”](https://github.com/a-ghorbani/pocketpal-ai/issues/371): opened 2025-07-11, closed 2026-11-10. Users reported failure after only a few messages across Android and iOS, including Gemma 3 and other models. Some reports said changing context size helped; others reported the issue persisted across models/settings. The maintainer bot explicitly closed it because v1.15.2 added a context-full banner with “increase context” or “new chat” recovery; it points to #882 for automatic trimming. This closure does NOT mean automatic long-chat compaction was implemented.
- [PR #763 — context-limit warning and recovery](https://github.com/a-ghorbani/pocketpal-ai/pull/763): merged 2026-06-06. Adds near/full context banner, fullness meter, device-memory-aware context-size slider, model reload and New-chat recovery. It does not summarize/compact old messages automatically.
- [Issue #882 — automatic chat compaction](https://github.com/a-ghorbani/pocketpal-ai/issues/882): opened 2026-08-28 and still open at the time of this audit. It requests automatic summarization/compaction around 95%, manual /compact-style action, and preservation of recent messages/key facts. The issue notes the summarization pass itself costs local inference time when using the currently loaded model.
- [Issue #401 — document attachments with RAG when context is exceeded](https://github.com/a-ghorbani/pocketpal-ai/issues/401): open feature request for retrieval of relevant document sections beyond the context window; useful future direction, not a general chat compaction implementation.
- [Issue #409 — models ignore configured context size](https://github.com/a-ghorbani/pocketpal-ai/issues/409): reports inconsistent context-size behavior, especially across model families.

### Important upstream code finding
A commit [790dfdd](https://github.com/a-ghorbani/pocketpal-ai/commit/790dfddd315449d3998e43e34944f78b843108c1) added ctx_shift: true to llama context initialization as a proposed fix for #371. However, the currently inspected upstream main and KHAN-X/PLOIT_AI main both resolve to the same commit d27b1653ef8a6e254bbe2c9cbc35f228ee683ea6, and the current src/store/ModelStore.ts initialization block does not contain ctx_shift. Therefore, do not blindly cherry-pick 790dfdd or assume it is part of current main. Investigate the commit's history, llama.rn version/API and why the parameter is absent before deciding whether context shifting is supported and safe in the current engine.

### PLOIT AI decision
Treat this as two separate workstreams:
1. Immediate reliability: verify model-specific context configuration, prompt token accounting, context-full recovery, and supported llama.cpp context-shift behavior. Do not simply raise context size or enable an unverified native option.
2. ChatGPT-like continuity: implement full transcript persistence plus automatic rolling summarization/compaction and relevant-history retrieval. Preserve original messages for display/export; send a bounded, model-valid prompt to inference.

The current fork already contains the upstream context-full warning/recovery UI from PR #763, but it does not yet satisfy the product requirement for long-running chats with automatic compaction. This is now confirmed P0.


## 10. First implementation step — llama.cpp context shifting

A dedicated implementation branch `feature/long-chat-context` was created from current `main`. In `src/store/ModelStore.ts`, `getEffectiveContextInitParams()` now passes `ctx_shift: true` to `initLlama` context parameters. This matches the llama.rn 0.13.0-rc.11 `ContextParams` type, which explicitly supports `ctx_shift?: boolean`; its documentation says it enables context shifting when prompts exceed context size and works with `n_keep` to preserve an initial prompt prefix.

Commit: `7b0e6392767e460c37b07d04a5ef72aa3406616d`.

Important limitation: this is an initial native-engine safeguard, not full ChatGPT-like memory/compaction. It cannot be assumed to solve an overlong prompt that is already larger than n_ctx before generation begins. It may discard older tokens from the active native context, and by itself it does not create summaries or retrieve older facts. The full transcript remains persisted in WatermelonDB. Do not claim long-chat support complete until device tests confirm behavior.

### Verification still required
- [ ] Run `yarn lint`, `yarn typecheck`, and `yarn test` in a complete checkout.
- [ ] Verify the exact `llama.rn` 0.13.0-rc.11 native implementation and Android/iOS behavior for `ctx_shift`.
- [ ] Confirm `n_keep` preserves the system prompt/template prefix correctly for this app's assembled messages.
- [ ] Test generation-time overflow separately from prompt-prefill overflow.
- [ ] Test on a real iPhone and Android device for stability, quality degradation and RAM pressure.
- [ ] Add tests for long Bengali, English, code, tool calls, multimodal turns, app restart and multiple context shifts.

The GitHub connector did not return a push workflow run for this commit; no CI result is claimed here.
