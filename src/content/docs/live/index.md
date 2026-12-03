---
title: "@holtjs/live — Holt Live SDK"
description: Zero-dependency TypeScript SDK for browser voice rooms, AudioWorklet dictation, server voice permits, anti-howling co-location, and WebGL2 camera effects.
---

`@holtjs/live` (`v0.1.3`) is a **zero-runtime-dependency** real-time voice, dictation, anti-howling, and WebGL2 camera effects TypeScript SDK extracted from production multiplayer voice spaces.

## Installation

```bash
pnpm add @holtjs/live
```

*(Optional peer dependency: `livekit-client` when using LiveKit voice transport.)*

## Subpath Architecture (25 Modular Subpaths)

### Browser Voice & Media

| Subpath | Responsibility |
|---|---|
| `@holtjs/live/client` | Browser voice room client lifecycle and transport management |
| `@holtjs/live/howl` | Anti-howling and acoustic co-location detection |
| `@holtjs/live/camera-fx` | WebGL2 real-time camera effects & background pipelines |
| `@holtjs/live/media` | Media device & track helpers |
| `@holtjs/live/opus` | Opus audio frame & packet utilities |
| `@holtjs/live/streams` | Streaming media & byte-stream utilities |
| `@holtjs/live/range` | Proximity voice attenuation & spatial range helpers |

### Web & Desktop Voice Dictation

| Subpath | Responsibility |
|---|---|
| `@holtjs/live/dictation` | Streaming voice dictation session & transcription orchestration |
| `@holtjs/live/dictation-worklet` | Low-latency AudioWorklet PCM capture processor |
| `@holtjs/live/terms` | Custom vocabulary & domain terminology biasing |

### Server Auth, Permits & Providers

| Subpath | Responsibility |
|---|---|
| `@holtjs/live/server` | Server-side voice permits, token issuance, and service auth |
| `@holtjs/live/providers` | Multi-provider capability registry |
| `@holtjs/live/upstream` | Upstream transport & connection pooling |
| `@holtjs/live/realtime/audio`, `/realtime/bridge`, `/realtime/gemini`, `/realtime/provider` | Realtime bidirectional audio bridge & model adapters |
| `@holtjs/live/origins/{openai,deepgram,azure,xai,qwen,soniox,byteplus}` | Pluggable speech-to-text & realtime provider origin adapters |
