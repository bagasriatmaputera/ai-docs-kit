Run the guidance pruning pass for {{projectName}} described under "Pruning Cadence" in `docs/ai/13-context-budget.md`. Change only files under `docs/ai`; do not change application code, and do not edit kit-managed files (listed with "kind": "managed" in `.ai-docs.json`).

1. Run `{{kitCommand}} check` and start from its findings: files over the Size Limits, broken paths and links, stale or incomplete domain guides.
2. Find rules that appear in more than one file and keep each in its single canonical location, leaving a one-line pointer elsewhere.
3. Find rules and file pointers that no longer match the repository. Verify against code, schema, or tests before removing or correcting them.
4. List domain guides whose `Last verified` date is older than `check.staleDays` and re-verify the highest-risk ones first.
5. Split oversized files by module, keeping a concise index in the original file and updating the routing table in `docs/ai/00-start-here.md`.
6. Record the pass as one fragment: `{{kitCommand}} change ai "Prune AI guidance"`.
7. Run `{{kitCommand}} check` again; it must report no errors.
8. Report what was merged, removed, re-verified, and split, plus anything left for the next pass. Do not commit.
