---
title: With unsigned-chat-for-older-versions, players on versions before 1.19.3 chat unsigned
kind: feature
cases:
  - chat:unsigned-older-versions
---

# With `unsigned-chat-for-older-versions`, players on versions before 1.19.3 chat unsigned

**Vanilla:** takes no player on another version. While it enforces secure chat, it refuses each message that isn't signed.

**Calcite:** does the same unless `unsigned-chat-for-older-versions` in `calcite.properties` is `true`. Then a player whom a plugin lets in from a version before 1.19.3 is told that secure chat isn't enforced, and may chat, `Network.chats_unsigned` in [`src/server/network.calx`](../../src/server/network.calx). Clients that were told it's enforced are sent the message as disguised chat, as they refuse a player's message with no signature. The log marks chat and `/me` with `[Not Secure]` and has no whispers and team messages, as in vanilla. [`src/test/older_chat.calx`](../../src/test/older_chat.calx) checks what each client is told and sent, and that everyone else still has to sign.

**Why:** those versions can't sign in a way that can be checked now, so they could only chat if secure chat was off for everyone ([D3044](../../docs/decisions/D3044.md)). It's off by default, as nobody can report such a message or prove who wrote it.

The rig's clients are all on the server's version, so `chat:unsigned-older-versions` names the case one would have.
