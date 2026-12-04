---
title: "@holtjs/live — Voice & Dictation SDK"
description: TypeScript SDK for browser voice rooms, spatial range attenuation, AudioWorklet speech dictation, anti-howling co-location, and WebGL2 camera effects.
---

`@holtjs/live` (`v0.1.3`) is a TypeScript SDK with zero runtime dependencies for browser voice rooms, spatial voice attenuation, real-time speech dictation, acoustic co-location howl suppression, and WebGL2 camera effects.

## Installation

```bash
pnpm add @holtjs/live
```

*(Optional peer dependency: `livekit-client` when using LiveKit voice transport.)*

## Modules

### Browser Voice & Media

| Import Path | Purpose |
|---|---|
| `@holtjs/live/client` | Browser voice room client lifecycle and transport management |
| `@holtjs/live/howl` | Acoustic co-location detection and anti-howling suppression |
| `@holtjs/live/camera-fx` | WebGL2 real-time camera effects and background pipelines |
| `@holtjs/live/media` | Media device and track helpers |
| `@holtjs/live/opus` | Opus audio frame and packet utilities |
| `@holtjs/live/streams` | Streaming media and byte-stream utilities |
| `@holtjs/live/range` | Proximity voice attenuation and spatial range helpers |

### Speech Dictation

| Import Path | Purpose |
|---|---|
| `@holtjs/live/dictation` | Streaming voice dictation session and transcription orchestration |
| `@holtjs/live/dictation-worklet` | Low-latency AudioWorklet PCM capture processor |
| `@holtjs/live/terms` | Custom vocabulary and domain terminology biasing |

### Server Permits & Realtime Bridges

| Import Path | Purpose |
|---|---|
| `@holtjs/live/server` | Server-side voice permits, token issuance, and service auth |
| `@holtjs/live/providers` | Multi-provider capability registry |
| `@holtjs/live/upstream` | Upstream transport and connection pooling |
| `@holtjs/live/realtime/audio`, `/realtime/bridge`, `/realtime/gemini`, `/realtime/provider` | Bidirectional realtime audio bridge and model adapters |
| `@holtjs/live/origins/{openai,deepgram,azure,xai,qwen,soniox,byteplus}` | Pluggable speech-to-text and realtime provider adapters |
