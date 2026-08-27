# Clear Chapter 01 Progression Design

## Goal

Make every major section in Chapter 01 understandable without asking the reader to infer what is being “upgraded.”

## Reader

A reader who knows what a large language model is but does not yet know DeerFlow's runtime concepts.

## Design

- Remove numbered “upgrade” labels. They are not DeerFlow terminology and do not describe a software version or a historical release.
- Name each section after the concrete transition it explains: model call to Agent loop, long-running work to Run, scattered facts to ThreadState, host filesystem to Sandbox, and output file to Artifact.
- Start each affected section from the limitation established by the previous section, then introduce one mechanism as the answer.
- Keep the existing source excerpts and technical conclusions unchanged.
- Add a content test that rejects numbered upgrade titles and locks the explicit replacement titles.

## Success Criteria

The Chapter 01 table of contents alone should tell the reader what each concept solves, and no section should contain the phrase “第几次升级.”
