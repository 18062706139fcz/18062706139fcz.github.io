# Core Code Flow Design

## Problem

Chapter 02 contains accurate source excerpts, but the excerpts emphasize local mechanisms before the reader has a complete call chain. The reader sees many important names without knowing which function calls the next one.

## Reader Goal

After reading Chapter 02, a non-expert should be able to trace one task through the real DeerFlow implementation and answer four questions:

1. Where does execution enter?
2. Which function creates and schedules the Run?
3. Where does the model/tool loop happen?
4. How do an output file and a successful Run become durable product state?

## Design

### Core spine

Use the pinned DeerFlow commit to establish this source-backed spine:

`thread.submit → stream_run → start_run → create_or_reject/create_task → run_agent → agent_factory → agent.astream → present_files → RunStatus.success`

Each core section must contain the contiguous source excerpt for its own transition. The chapter-level recap renders the same calls as a nested stack with real file paths and links back to the explanatory section.

### Hierarchy

- Core sections receive a numbered “主链” marker.
- Configuration and assembly details receive an “主链内部” marker tied to `run_agent`.
- SSE, Middleware, Memory, Sub-agent, Sandbox, Checkpoint, events, and streaming receive a “挂在 …” marker naming the core call they affect.
- Branches never appear as peers of the core spine in the recap.

### Writing rule

Every core section answers “input → call → output.” Every branch section starts by naming the core call currently paused and ends by naming the call to which execution returns.

### Visual rule

Replace the prose-heavy six-sentence recap with a compact code call stack. Use one row per call, restrained inline code, visible indentation, and a one-line result. On mobile, file paths may wrap but the call order must remain vertical and readable without horizontal page overflow.

## Verification

- Content tests lock the ordered core snippet IDs and branch anchors.
- Browser tests require the call stack, core markers, and branch markers.
- Source-contiguity tests continue checking every excerpt against the pinned DeerFlow commit.
- Desktop and mobile screenshots verify information density and wrapping.
