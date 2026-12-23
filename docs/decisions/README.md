# Decisions

Each decision from D2560 on has a file here. The earlier ones are rows in [`decisions.md`](../decisions.md) and stay there.

## A decision's file

Name it for its number, such as `D2561.md`:

```markdown
# D2561: What was decided, in one line

- **Date:** 2026-12-22
- **Applies from:** Phase 7

What was decided and why.
```

- **Number:** use the next one that's free in this folder and in the open pull requests. If another pull request with your number is merged first, rename your file and change its heading and every link to it. Do that before you merge `main` into your branch, so Git finds no conflict.
- **From a fork:** take the next free number and leave the rest to us. Some free numbers are already held for work with no pull request yet, so we may give your decision another before we merge it.
- **Later changes:** never edit a decision that's on `main`. Write a new one that names the one it supersedes.
- **Links:** link to the decision's own file, or to `decisions.md` for one that's a row there.
