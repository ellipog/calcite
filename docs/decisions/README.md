# Decisions

Each decision from D2560 on has a file here. The earlier ones are rows in [`decisions.md`](../decisions.md) and stay there.

## A decision's file

Name it for its number, such as `D2560.md`:

```markdown
# D2560: What was decided, in one line

- **Date:** 2026-12-22
- **Applies from:** Phase 7

What was decided and why.
```

- **Number:** use the next one that's free in this folder and in the open pull requests. If another pull request takes it first, Git reports a conflict in the file. Rename yours and change its heading.
- **Later changes:** never edit a decision that's on `main`. Write a new one that names the one it supersedes.
- **Links:** link to the file itself, as in `[D2560](docs/decisions/D2560.md)`. A decision that's a row is linked as `[D16](docs/decisions.md)`.
