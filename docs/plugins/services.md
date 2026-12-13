---
title: Services
description: Functions one plugin exports under a name and a version for other plugins to call.
---

# Services

A service is a set of functions one plugin exports for others to call, with bytes in and bytes out, whether each plugin is native or WebAssembly. A plugin exports a service by name and semantic version while it loads, and another looks it up by the exporting plugin's ID, the name and a version requirement, then calls its functions by index.

None of this works yet. The calls need the `services` feature, which the host doesn't offer, and each returns `unsupported`. This page has no example for that reason. Check `has_feature(FEATURE_SERVICES)` before relying on it.

## Exporting

`@export_service(name:, version:)` goes on `fn(ctx, input: List<u8>) -> List<u8>`, which may also fail with `AbiError`. It exports the service as the plugin loads, and runs the function for each call, in the caller's scope, with the arguments as `input`; what it returns is the caller's result. `version` defaults to `1.0.0`. A plugin with an `@export_service` part fails to load with `unsupported` until the calls work.

A call to an exported service arrives as a `service` call: its target is the service's handle, and its input starts with the function's index, in 4 bytes, then the arguments.

## Calls

The calls need the `messaging` capability, which is granted on request.

| Call | Does | Fails with |
| --- | --- | --- |
| `service_export(name, version)` | Exports a service and returns its handle. Global instance, while the plugin loads. | `unsupported`. |
| `service_lookup(plugin, name, version)` | Finds another plugin's service whose version meets a requirement, such as `^1.2`, and returns its handle. Region, global instance, worldgen and network thread. | `unsupported`. |
| `service_call(service, function, input)` | Calls a function of a service, by its index, in the caller's scope, and returns its result. The service defines what `input` and the result hold. Region, global instance, worldgen and network thread. | `unsupported`. |

Not in the host yet: `service_export`, `service_lookup`, `service_call`. They return `unsupported`.

Reference: [service](api/service.md).
