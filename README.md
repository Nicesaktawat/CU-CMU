# Sawasdee Thailand

A responsive Thailand trip planner and situational Thai coach using Next.js, TypeScript, Leaflet and Convex. The Chiang Mai demo is available at `/demo`.

## Local development

```sh
npm install
npx convex dev
npm run dev
```

Use the Next.js URL printed in the terminal. When `NEXT_PUBLIC_CONVEX_URL` is configured, create an account or sign in with a username and password. Trips are saved to the signed-in account and can be reopened from the saved-trip dropdown. A pre-account trip saved in the same browser can be imported on first sign-in. Bobby is a real account on the Convex development deployment. Its local PIN is accepted only on the loopback Next.js development server when the Bobby settings in `.env.local` match the configured deployment. Convex Auth uses a separate generated credential for the account.

### Provider settings

Set these in **Deployment Settings → Environment Variables** on the Convex development deployment. Next.js uses the public Convex URL in `.env.local` to connect.

| Variable | Purpose |
| --- | --- |
| `EXA_API_KEY` | Must-do activities with attraction sources, nearby search, hotel suggestions and optional airline route research |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_THAI_VOICE_ID` | Thai text-to-speech, Convex audio caching and optional pronunciation transcription |
| `GROK_API_KEY` | Structured itinerary generation, trip edits and Thai roleplay |
| `GROK_BASE_URL`, `GROK_MODEL`, `ELEVENLABS_TTS_MODEL` | Optional provider overrides |

Choose **New trip** to set a family, dating, working, or solo profile. Select nearby provinces to consider and enter work requirements for a digital-nomad search. Open **Trip ideas** for sourced activities, hotels, flight routes, and workspaces. **Learn about this place** shows source-backed history, must-do activities, menu items and a rating where one is published. Flight routes and work facilities remain subject to the operator’s current details.

Saved trips support edits, itinerary rebuilds and deletion. Add, edit or remove stops directly, or ask the Grok assistant to add sourced places to available time slots. The Thai coach generates phrases and roleplay for the selected stop. Exa provides the research used by Grok. Without Grok, the supported cities can still use curated itinerary templates and manual edits. Without ElevenLabs, phrase playback uses a Thai system voice when available.

Map tiles default to OpenStreetMap. Set both map variables in [.env.example](.env.example) to configure a different tile service and attribution. [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)

```sh
npm run typecheck
npm run build
```
