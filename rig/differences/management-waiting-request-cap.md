---
title: A management client that sends more than 128 KiB while its request waits is closed
kind: exploit
cases:
  - management:waiting-request-cap
---

# A management client that sends more than 128 KiB while its request waits is closed

**Vanilla:** `Connection.dispatchIncomingRequest` (Vanilla 26.4) hands a method that runs on the server's thread to it and waits there, in `join()`, on the Netty thread that reads the client. Nothing more is read from the client until the method has run, and what it sends waits in the system's socket buffers. The connection isn't closed for it.

**Calcite:** `Serving` in [`src/server/management.calx`](../../src/server/management.calx) has one thread for all its clients, which doesn't wait for the server's, so it goes on reading. What a client sends while its request waits is kept in memory and read once the request is answered. A client with more than `MAX_BUFFER` there, two of the longest messages (128 KiB), is closed: with code 1009 and `Buffered data exceeds 131072 bytes while a request is pending.`, or with the goodbye its protocol has where that's older than close codes. `pending_buffer_cap` in [`src/test/management.calx`](../../src/test/management.calx) covers it.

**Why:** Nothing else bounded those bytes, so a client with the secret could have the server keep whatever it sent. A request waits for one tick at most on a server that keeps up, and a tool that waits for its answers before it asks again never comes near the limit.

No rig probe sends that much to a waiting request, so `management:waiting-request-cap` names the case one would have.
