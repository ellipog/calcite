---
title: white-list defaults to false instead of true
kind: feature
cases:
  - properties:white-list-default
---

# `white-list` defaults to `false`

**Vanilla:** Minecraft 26.3 and 26.4 default `white-list` in `server.properties` to `true` with an empty `whitelist.json`, so a fresh server refuses every player until someone edits `whitelist.json` or runs `/whitelist`.

**Calcite:** `white-list` defaults to `false`, so a fresh server lets players join immediately. Turning it on with `white-list=true` or `whitelist on` behaves identically to vanilla.

**Why:** having a brand-new server lock out its own owner on first join adds friction without helping local or quick-start setups. Players who want a private server can run `whitelist on` and `whitelist add <name>` in the console, set `white-list=true` in `server.properties`, or pick a whitelisted preset on the download page.
