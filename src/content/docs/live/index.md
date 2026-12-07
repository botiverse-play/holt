---
title: "@holtjs/live — Voice & Dictation SDK"
description: TypeScript SDK for browser voice rooms, streaming speech dictation, a hostable dictation and meeting-room server, anti-howling co-location, and WebGL2 camera effects.
---

`@holtjs/live` (`v0.6.0`) is a TypeScript SDK with zero runtime dependencies. It covers the browser side of voice rooms and dictation, and the server side that issues permits, streams speech to text and hosts meeting rooms. The same server code runs on Cloudflare Workers and on Node.js.

It powers voice dictation in [Raft](https://raft.build) and meetings and captions in Raft Deck.

## Installation

```bash
pnpm add @holtjs/live
```

The package declares no dependencies. A page that still uses the legacy LiveKit room path installs `livekit-client` itself; `@holtjs/live/client` loads it only on that path.

## Modules

### Browser

| Import Path | Purpose |
|---|---|
| `@holtjs/live` | Shared constants and types (`PURPOSES`, `Caption`, `VoicePermit`, …); no DOM, no runtime |
| `@holtjs/live/client` | Join a Cloudflare Realtime voice room: tuned microphone, iOS playback unlock, reconnects, live captions, route probing |
| `@holtjs/live/dictation` | Web and Electron streaming dictation engine: 16 kHz AudioWorklet capture, WebCodecs Opus with PCM16 fallback, HTTP whole-utterance fallback |
| `@holtjs/live/dictation-worklet` | Self-contained `AudioWorkletProcessor` bundle for strict `script-src 'self'` CSP |
| `@holtjs/live/howl` | Anti-howling feedback detector and co-location acoustic fingerprint matcher (also runs on servers) |
| `@holtjs/live/camera-fx` | WebGL2 virtual background, beauty filter and fail-closed camera mirroring |
| `@holtjs/live/media` | Room HTTP API types shared by client and server |

### Server

| Import Path | Purpose |
|---|---|
| `@holtjs/live/server` | Voice permits (`hv1` / `hv2`) and service-signed auth; pure Web Crypto |
| `@holtjs/live/server/core` | The dictation server: permits, `GET /v1/stream` (single-use and reusable 1-hour tokens), `POST /v1/dictate`, quota, Soniox, transcript refinement, and Deck-style protocol v1 streams |
| `@holtjs/live/server/node` | Node-only parts: an Opus worker pool and a WebSocket dialer |
| `@holtjs/live/server/rooms` | The meeting-room server: Cloudflare Realtime SFU room Durable Object, server-side meeting transcription, Cloudflare and Agora adapters, `routeRooms` |
| `@holtjs/live/server/rooms/core` | The same without the Durable Objects (no `cloudflare:workers` import) |

### Speech building blocks

These run on Cloudflare Workers and on Node.js alike.

| Import Path | Purpose |
|---|---|
| `@holtjs/live/opus`, `@holtjs/live/opus.wasm` | libopus codec (bring the shipped `opus.wasm`) |
| `@holtjs/live/upstream` | Upstream WebSocket dialing (`setWsDialer` on Node) |
| `@holtjs/live/frames` | Parses the client control frames of `GET /v1/stream` |
| `@holtjs/live/refine` | Transcript refinement: prompts, skip rules, guardrails |
| `@holtjs/live/terms` | Custom vocabulary and hotword biasing |
| `@holtjs/live/providers`, `@holtjs/live/streams` | Provider capability registry and streaming helpers |
| `@holtjs/live/origins/{soniox,openai,deepgram,azure,xai,qwen,byteplus}` | Speech-to-text provider adapters |
| `@holtjs/live/realtime/{audio,bridge,gemini,provider}` | Bidirectional realtime voice bridge and model adapters |

## Dictation in the browser

```ts
import workletUrl from "@holtjs/live/dictation-worklet?url";
import { createDictationClient } from "@holtjs/live/dictation";

const client = createDictationClient({
  workletUrl,
  requestPermit: ({ version, mode, language, signal }) =>
    myBackend.mintDictationPermit({ version, mode, language, signal }),
  callbacks: {
    onSnapshot: ({ text, stableLen }) => renderDraft(text, stableLen),
    onError: (err, ctx) => handleError(err, ctx),
  },
});

await client.prewarm();
await client.start({ mode: "tap", language: "zh" });
await client.stop();
```

## Hosting the dictation server

`server/core` is one implementation of the dictation server for any host. It uses only `crypto.subtle`, `fetch`, `WebAssembly` and timers, so the same code runs in a Cloudflare Worker or a Node.js server. Shipped clients work unchanged.

```ts
import { createLiveCore, createMemoryStore } from "@holtjs/live/server/core";

const core = createLiveCore({
  keys: { SONIOX_API_KEY: env.SONIOX_API_KEY, SONIOX_REGION: "jp" },
  signing: { kid: "k1", secret: env.PERMIT_SECRET },
  store: createMemoryStore(), // several replicas: your own LiveStore
  refine: { apiKey: env.DEEPSEEK_API_KEY },
  log: (event) => logger.info(event), // never transcript text, permits or keys
});

// your backend, for a signed-in user: a reusable 1-hour token
const permit = await core.issuePermit({ sub: userId, scope: serverId, maxMs: 600_000, dailyLimitS: 7_200, reusable: true });

// GET /v1/stream: check before the upgrade, then hand the socket over
const a = await core.prepareStream({ permit, authorization, subprotocols, origin });
if (!a.ok) return reply(a.status, a.headers, a.body);
// upgrade with a.protocol, then core.openStream(socket, a.ticket)
```

Storage is the `LiveStore` interface. Any implementation must pass the bundled `runStoreConformance` suite.

## Hosting meeting rooms

`server/rooms` is the room server of the holt-live service, moved into the package. A product's own Worker can host its meeting rooms and server-side transcription instead of calling holt-live. The wire formats are unchanged, so `@holtjs/live/client` needs only the grant URL of the host.

```ts
import { CfSfuRoomBase, TranscribeRoomBase, routeRooms } from "@holtjs/live/server/rooms";

export class CfSfuRoom extends CfSfuRoomBase<Env> {
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env, roomsHost(env)); }
}
export class TranscribeRoom extends TranscribeRoomBase<Env> {
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env, roomsHost(env)); }
}

export default {
  async fetch(request: Request, env: Env) {
    const rooms = await routeRooms(request, roomsHost(env), { authorize: (req) => authorizeRoom(env, req) });
    return rooms ?? app.fetch(request, env);
  },
};
```

`roomsHost(env)` returns a `RoomsHost`: the secrets, the `wss://` origin, the Durable Object stubs and the callbacks for room events, transcription results and the audio tap.

## More

The package README on [npm](https://www.npmjs.com/package/@holtjs/live) has the full API notes, the changes in each version, and the Node.js setup for the speech building blocks.
