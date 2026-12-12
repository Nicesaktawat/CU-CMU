# 🐘 Sawasdee Thailand: Nationwide AI Travel & Situational Thai Coach

**Complete Technical Architecture & Function Specification (Vibe-Coding Ready)**

> **Hackathon Track Alignment:**
>
> * **Grok Bot (Main Track):** Multi-city Thailand itinerary reasoning, Top-3 slot ranking, city-aware multi-modal transport planner, tool-calling AI trip editor, and vendor/driver haggling simulator.
>
> * **Exa.ai Track:** Live neural search across any Thai destination (Bangkok, Chiang Mai, Phuket, Ayutthaya, Krabi, etc.) for local venues, seasonal festivals, transport rules, and nearby map search (`highlights: true`).
>
> * **Convex Track:** Real-time reactive database syncing Top-3 slot choices, live GPS map pins, per-person dual-currency budget, and chat edits instantaneously.
>
> * **ElevenLabs Track:** Low-latency native Thai TTS (`eleven_v4_turbo`) cached in Convex File Storage + optional pronunciation check (`scribe_v3`).
>
> * **Mexty.ai Track:** Adaptive Thai learning (Zero vs. Basic + regional dialects like Northern *Kam Mueang*, Southern *Phasa Tai*, or Isan) and inclusive high-contrast **"Show Driver / Vendor"** full-screen flashcards.

## 1. Tech Stack & Environment Variables

### Stack

* **Frontend:** Next.js 14+ (App Router), TypeScript, Tailwind CSS, `lucide-react`, `react-leaflet` + `leaflet`

* **Backend & Real-Time DB:** Convex (`convex`)

* **AI & Search SDKs:** `openai` (configured for xAI / Grok Bot endpoint), `exa-js`

* **Voice & FX APIs:** ElevenLabs REST API (`v1/text-to-speech`, `v1/speech-to-text`), Open Exchange Rates free endpoint (`https://open.er-api.com/v6/latest/`)

### `.env.local` & Convex Environment Variables

```
CONVEX_DEPLOYMENT=
NEXT_PUBLIC_CONVEX_URL=

# Set these in Convex Dashboard -> Settings -> Environment Variables
GROK_API_KEY=xai-...
GROK_BASE_URL=https://api.x.ai/v1
EXA_API_KEY=...
ELEVENLABS_API_KEY=...
ELEVENLABS_THAI_VOICE_ID=21m00Tcm4TlvDq8ikWAM # Replace with a clear Thai-capable voice ID

```

## 2. Nationwide Thailand Multi-Modal Transport Matrix

The AI transport router automatically matches available transit modes to the selected Thai city/province, time of day, weather, distance, and per-person budget:

| Transport Mode | Where Available | Typical Fare / Pass | How to Book, Unlock, or Pay |
| :--- | :--- | :--- | :--- |
| **Anywheel Bicycle** | Chiang Mai (Old City/Nimman), Bangkok (Chula/Silom/parks), Phuket, Universities | `฿10–20` per 30 mins or Day Pass | Download **Anywheel** app -> Scan QR code on handlebar lock -> Park inside designated green Anywheel zone & lock manually. |
| **MuvMi (EV Tuk-Tuk)** | Bangkok (Chula-Samyan, Ari, Rattanakosin/Old Town, Sukhumvit, Silom, Chatuchak) | `฿15–45` per hop (shared) or private ride | Download **MuvMi** app -> Select pickup & drop-off hop-spots -> Pay in-app via PromptPay QR / card -> Show 4-digit ride code to driver. |
| **Traditional Tuk-Tuk** | Nationwide (Bangkok, Chiang Mai, Ayutthaya, Phuket, Krabi) | `฿60–200+` (negotiated) or hourly rental in Ayutthaya | Wave down -> **Agree on exact fare before boarding** -> Pay cash on arrival. |
| **BTS Skytrain / MRT / ARL** | Bangkok & Metro Area | `฿17–62` per trip (`฿150` BTS Day Pass) | Tap **Visa/Mastercard EMV contactless** directly at MRT/ARL gates, or buy single-journey token/Rabbit Card at station machines. |
| **Chao Phraya & Canal Boats** | Bangkok (Riverside temples, Asiatique, Chinatown, Pratunam) | `฿16–40` (Orange/Blue Flag) | Buy ticket at pier booth or onboard conductor (cash) -> Watch colored flag at stern before boarding. |
| **Chiang Mai Electric Tram & RTC Bus** | Chiang Mai (15-stop Old City/Riverside loop & Airport 24L/24R) | `฿20` Tram (`฿99` Day Pass) / `฿50` Airport Bus | Scan PromptPay QR onboard or pay cash/tap card at boarding door. |
| **Songthaew (Red / Colored Trucks)** | Chiang Mai (Red), Phuket/Krabi/Pattaya (Blue/White/Songthaew routes) | `฿10–40` shared loop; `฿150+` chartered | Wave palm down -> Tell driver destination through window -> Press buzzer/bell to stop -> Pay cash at window after exiting. |
| **Grab / Bolt / Maxim / Lineman** | Nationwide (cars, SUVs, and **GrabBike / Bolt Bike** motorbikes) | `฿35–250+` depending on distance & vehicle | Pin exact gate/entrance in app -> Choose Cash or Card -> Match license plate. |
| **Intercity Train / Bus / Ferry** | Cross-province (SRT Sleeper Train, 12Go buses, Lomprayah/ferries to islands) | `฿100–1,500+` | Book via **SRT D-Ticket**, **12Go**, or pier counter 30–60 mins prior. |

## 3. Complete Convex Database Schema (`convex/schema.ts`)

```
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  trips: defineTable({
    destinationCity: v.string(), // e.g., "Chiang Mai", "Bangkok", "Phuket", "Ayutthaya", "Krabi", or "Bangkok + Chiang Mai"
    mapViewport: v.object({
      centerLat: v.number(),
      centerLng: v.number(),
      zoom: v.number(),
      regionStyle: v.string(), // "northern_mountains" | "bangkok_river" | "southern_islands" | "central_heritage"
    }),
    arrivalDateTime: v.string(), // ISO string e.g. "2026-12-12T13:30:00+07:00"
    departureDateTime: v.string(),
    flightNumber: v.optional(v.string()), // Optional e.g. "TG104" / "FD3431" -> auto-adds airport arrival leg (BKK/DMK/CNX/HKT/KBV)
    seasonContext: v.string(), // e.g., "Cool High Season (Dec) - Ideal for biking & outdoor markets"
    activeFestivals: v.array(v.string()), // Grounded via Exa for exact travel dates & city
    travelersCount: v.number(), // Default 1 (displays per-person & group totals)
    budget: v.object({
      homeCurrency: v.string(), // e.g., "USD", "EUR", "JPY", "CNY", "SGD", "KRW", "GBP", "THB"
      perPersonHomeAmount: v.number(),
      exchangeRateToTHB: v.number(), // Live FX rate fetched at trip creation
      rateUpdatedAt: v.string(),
      perPersonTHB: v.number(),
    }),
    learnerProfile: v.object({
      genderPoliteness: v.union(v.literal("khrap"), v.literal("kha")),
      thaiLevel: v.union(v.literal("zero"), v.literal("basic")),
      accessibilityMode: v.boolean(), // High-contrast, large-font "Show Local" mode (Mexty.ai track)
    }),
    status: v.union(
      v.literal("researching"),
      v.literal("generating"),
      v.literal("ready"),
      v.literal("error")
    ),
    statusMessage: v.optional(v.string()),
    exaSources: v.array(
      v.object({
        title: string(),
        url: v.string(),
      })
    ),
  }),

  slots: defineTable({
    tripId: v.id("trips"),
    dayNumber: v.number(),
    order: v.number(), // 1, 2, 3, 4...
    timeWindow: v.string(), // e.g., "14:30 – 16:30"
    slotTheme: v.string(), // e.g., "Afternoon Temple & Old Town Ride"
    selectedOptionIndex: v.number(), // Defaults to 0 (⭐ Top Pick), user can switch 0, 1, or 2
    options: v.array(
      v.object({
        id: v.string(), // "opt_0", "opt_1", "opt_2"
        isTopRecommendation: v.boolean(), // true for index 0
        whyTopPick: v.optional(v.string()), // e.g., "Best for cool weather & Anywheel bike path"
        name: v.string(), // e.g., "Wat Umong" or "Wat Arun & Tha Tien"
        lat: v.number(),
        lng: v.number(),
        iconType: v.string(), // "airport" | "forest" | "beach" | "temple" | "city" | "market" | "food" | "cafe"
        hashtags: v.array(v.string()), // e.g., ["#City", "#Forest", "#Beach", "#BikeFriendly", "#NightMarket", "#Under100THB"]
        budgetPerPersonTHB: v.number(), // Food/entry/activity spend per person in THB
        localContext: v.string(), // Grounded insight from Exa
        etiquetteTip: v.string(), // Local cultural warning/tip
        transportFromPrev: v.object({
          mode: v.string(), // "Anywheel Bicycle" | "MuvMi EV Tuk-Tuk" | "Tuk-Tuk" | "BTS / MRT" | "Chao Phraya Boat" | "Chiang Mai Electric Tram" | "Songthaew" | "Grab / Bolt" | "GrabBike" | "Walk"
          durationMins: v.number(),
          costPerPersonTHB: v.number(),
          howToBookOrPay: v.string(), // Step-by-step ticket, QR unlock, EMV tap, or haggling guide
          appOrBookingHint: v.optional(v.string()), // e.g., "Anywheel App -> Scan QR -> Park in Green Zone" or "MuvMi App -> Hop-spot #12"
          driverThaiPhrase: v.string(), // e.g., "ไปท่าเตียนครับ เท่าไหร่ครับ"
          driverPhonetic: v.string(), // e.g., "Bpai Thâa Tian khráp, thâo-rài khráp"
        }),
        situationalPhrases: v.array(
          v.object({
            phraseId: v.string(),
            situationLabel: v.string(),
            thaiScript: v.string(),
            phonetic: v.string(),
            toneGuide: v.string(),
            englishMeaning: v.string(),
            regionalDialectBonus: v.optional(v.string()), // Northern Kam Mueang, Southern, or Isan local phrase
          })
        ),
      })
    ),
  }).index("by_trip", ["tripId"]),

  phraseProgress: defineTable({
    tripId: v.id("trips"),
    phraseKey: v.string(),
    thaiScript: v.string(),
    audioStorageId: v.optional(v.id("_storage")),
    mastered: v.boolean(),
  }).index("by_trip_and_key", ["tripId", "phraseKey"]),

  chatMessages: defineTable({
    tripId: v.id("trips"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    actionTaken: v.optional(v.string()),
  }).index("by_trip", ["tripId"]),
});

```

## 4. Master Function Catalog (22 Functions Across 6 Modules)

### Module A: Convex Database Mutations & Queries (`convex/trips.ts`)

*Qualifies for **Convex Track** (real-time reactive sync across map, Top-3 cards, budget bar, and AI chat).*

#### 1. `createTrip` (`mutation`)

* **Purpose:** Initializes a new Thailand trip record with chosen destination city/region, currency (`สกุลเงิน`), per-person budget, flight/dates, interests, and Thai learning profile, then schedules `generateFullTrip`.

* **Inputs:**

  ```
  {
    destinationCity: string; // "Bangkok" | "Chiang Mai" | "Phuket" | "Ayutthaya" | "Krabi" | "Pattaya" | custom Thai city
    arrivalDateTime: string;
    departureDateTime: string;
    flightNumber?: string;
    travelersCount: number;
    homeCurrency: string; // "USD" | "EUR" | "JPY" | "CNY" | "SGD" | "KRW" | "GBP" | "THB"
    perPersonHomeAmount: number;
    interests: string[];
    learnerProfile: {
      genderPoliteness: "khrap" | "kha";
      thaiLevel: "zero" | "basic";
      accessibilityMode: boolean;
    };
  }
  
  ```

* **Output:** `Id<"trips">`

* **Implementation Notes:** Resolves initial `mapViewport` center coordinates for the selected city (e.g., Bangkok `13.7563, 100.5018`, Chiang Mai `18.7883, 98.9853`, Phuket `7.8804, 98.3923`, Ayutthaya `14.3532, 100.5689`, Krabi `8.0863, 98.9063`) and triggers `ctx.scheduler.runAfter(0, internal.actions.grokAgent.generateFullTrip, { tripId })`.

#### 2. `getTripDashboard` (`query`)

* **Purpose:** Single reactive subscription feeding the entire trip workspace (Cute Thailand Map, Top-3 Slot Cards, Per-Person Budget Bar, Thai Flashcards, and Chatbot).

* **Inputs:** `{ tripId: v.id("trips") }`

* **Output:** `{ trip, slots, phraseProgressMap, chatMessages }`

#### 3. `selectSlotOption` (`mutation`)

* **Purpose:** Switches `selectedOptionIndex` (`0`, `1`, or `2`) when the tourist taps any of the Top-3 choices for a time slot—immediately updating the map pin, transport leg (e.g., switching from Anywheel bike to MuvMi EV Tuk-Tuk), per-person budget total, and situational Thai cards.

* **Inputs:** `{ slotId: v.id("slots"), optionIndex: v.number() }`

* **Output:** `null`

#### 4. `saveGeneratedPlan` (`internalMutation`)

* **Purpose:** Atomically saves the live FX rate, map viewport, season/festival context, Exa citation sources, and generated Top-3 slots into Convex, setting trip `status: "ready"`.

* **Inputs:** `{ tripId, mapViewport, exchangeRateToTHB, rateUpdatedAt, seasonContext, activeFestivals, exaSources, slots }`

* **Output:** `null`

#### 5. `applyChatPlanMutation` (`internalMutation`)

* **Purpose:** Executes live itinerary edits triggered by Grok Bot's tool calls (replacing a slot's active option, switching transport to Anywheel/MuvMi/Tuk-Tuk/BTS/Grab, or adding a custom Thai phrase) and logs the action in `chatMessages`.

* **Inputs:** `{ tripId, mutationType, targetSlotOrder?, newOptionData?, newTransportData?, newPhraseData?, assistantReply, actionSummary }`

* **Output:** `null`

#### 6. `togglePhraseMastered` (`mutation`)

* **Purpose:** Marks a Thai phrase as learned/mastered and updates the adaptive learning progress indicator (**Mexty.ai** track).

* **Inputs:** `{ tripId: v.id("trips"), phraseKey: string, thaiScript: string, mastered: boolean }`

* **Output:** `null`

#### 7. `savePhraseAudioId` (`internalMutation`)

* **Purpose:** Caches the ElevenLabs MP3 `audioStorageId` in Convex File Storage so subsequent plays take `<50ms`.

* **Inputs:** `{ tripId: v.id("trips"), phraseKey: string, thaiScript: string, audioStorageId: v.id("_storage") }`

* **Output:** `null`

### Module B: Live Currency, Flight & Season Context (`convex/actions/contextEngine.ts`)

*Qualifies for **Real-Time Utility** & **Grok Bot Grounding**.*

#### 8. `getLiveExchangeRate` (`internalAction`)

* **Purpose:** Fetches real-time foreign exchange rates for the tourist's chosen currency (`สกุลเงิน`) to `THB`.

* **Inputs:** `{ homeCurrency: string }`

* **Output:** `{ rateToTHB: number; updatedAt: string }`

* **Implementation Notes:** Calls `https://open.er-api.com/v6/latest/${homeCurrency}` with deterministic fallback rates (`USD: 34.2`, `EUR: 36.8`, `JPY: 0.225`, `CNY: 4.72`, `SGD: 25.4`, `KRW: 0.0245`, `THB: 1`) so flaky Wi-Fi never blocks generation.

#### 9. `resolveSeasonAndFlightContext` (`internalAction`)

* **Purpose:** Computes Thailand regional weather rules (North vs. Central vs. Gulf/Andaman Coast), checks active festivals for the exact dates & city, and calculates arrival buffer time if an optional `flightNumber` is provided (mapping to `BKK`, `DMK`, `CNX`, `HKT`, `KBV`, or `USM`).

* **Inputs:** `{ destinationCity: string; arrivalDateTime: string; departureDateTime: string; flightNumber?: string }`

* **Output:** `{ seasonLabel: string; weatherAdvice: string; activeFestivals: string[]; airportName?: string; firstAvailableTimeLocal: string }`

### Module C: Exa Live Local Discovery & Map Search (`convex/actions/exaSearch.ts`)

*Qualifies for **Exa.ai Track** (`exa-js` neural search with highlights).*

#### 10. `fetchThailandDestinationContext` (`internalAction`)

* **Purpose:** Runs 3 parallel Exa neural searches tailored to `destinationCity`, `interests`, `arrivalDateTime`, and `perPersonTHB` budget—gathering authentic spots, seasonal festivals, and exact local transit options (Anywheel bike zones, MuvMi service areas, BTS/MRT lines, Songthaew routes, or island ferries).

* **Inputs:** `{ destinationCity: string; interests: string[]; arrivalDateTime: string; perPersonTHB: number }`

* **Output:** `{ highlightsText: string; sources: { title: string; url: string }[] }`

#### 11. `searchNearbySpots` (`action`)

* **Purpose:** Powers the live search bar on top of the Cute Thailand Map. Searches Exa for places matching `searchQuery` near `destinationCity` / `userLat, userLng`, enriches with coordinates, hashtags, per-person budget, best transit mode, and a Thai ordering phrase.

* **Inputs:** `{ tripId: v.id("trips"); destinationCity: string; searchQuery: string; userLat?: number; userLng?: number }`

* **Output:** `Array<{ name, lat, lng, iconType, hashtags, budgetPerPersonTHB, localContext, recommendedTransport, thaiPhrase, phonetic }>`

### Module D: Grok Bot Planner, Transport Router & Chat Editor (`convex/actions/grokAgent.ts`)

*Qualifies for **Grok Bot Main Track** & **Mexty.ai Track**.*

#### 12. `generateFullTrip` (`internalAction`)

* **Purpose:** Master orchestrator action. Runs `getLiveExchangeRate`, `resolveSeasonAndFlightContext`, and `fetchThailandDestinationContext` in parallel, then calls Grok Bot with Structured JSON Output to generate the Top-3-per-slot itinerary and saves via `saveGeneratedPlan`.

* **Inputs:** `{ tripId: v.id("trips") }`

* **Output:** `null`

* **Grok Bot System Prompt Rules:**

  1. Generate 3–4 chronological time slots per day starting after `firstAvailableTimeLocal` (including airport transit from `BKK`/`DMK`/`CNX`/`HKT` if `flightNumber` was supplied).

  2. For **EVERY** time slot, generate **3 ranked options** (`options[0]`, `options[1]`, `options[2]`):

     * `options[0]` (`isTopRecommendation: true`) is optimized for arrival time, season/festival, and per-person budget.

     * `options[1]` and `options[2]` offer contrasting vibes (e.g., `#City` `#StreetFood` vs. `#Forest` `#Nature` vs. `#Beach` `#Culture` vs. `#HiddenGem`).

  3. **City-Accurate Multi-Modal Transport:** Recommend the most authentic, practical mode for that specific Thai city and distance:

     * *Bangkok:* **MuvMi EV Tuk-Tuk**, **BTS Skytrain / MRT / Airport Rail Link**, **Chao Phraya Express Boat**, **Anywheel Bicycle** (Chula/Silom/parks), **Tuk-Tuk**, **Grab / Bolt / GrabBike**.

     * *Chiang Mai:* **Anywheel Bicycle** (Old City/Nimman), **Chiang Mai Electric Tram**, **Red Songthaew**, **RTC Bus 24L/24R**, **Tuk-Tuk**, **Grab / Bolt**.

     * *Ayutthaya / Sukhothai:* **Anywheel / Rental Bicycle**, **Chartered Tuk-Tuk**, **Songthaew**.

     * *Phuket / Krabi / Islands:* **Songthaew (Blue/Local)**, **Longtail Boat / Ferry**, **Smart Bus**, **Tuk-Tuk**, **Grab / Bolt / InDrive**.

  4. Include step-by-step `howToBookOrPay` (e.g., *"Open Anywheel app, scan QR on bike lock, park in green zone"*, *"Book hop-spot in MuvMi app"*, *"Tap Visa contactless at MRT gate"*, or *"Negotiate Tuk-Tuk fare before boarding"*), `driverThaiPhrase`, and 2 situational Thai phrases using the user's polite particle (`ครับ` vs `ค่ะ`) + `regionalDialectBonus` when `thaiLevel === "basic"`.

#### 13. `editTripWithGrokChat` (`action`)

* **Purpose:** Powers the interactive AI Chatbot Helper using Grok Bot **Tool Calling** so natural-language requests immediately update the map, transport mode, budget, or Thai phrases.

* **Inputs:** `{ tripId: v.id("trips"); userMessage: string }`

* **Output:** `{ reply: string; actionTaken?: string }`

* **Grok Tool Definitions:**

  * `replace_slot_with_place`: Replaces a slot's active option with a new venue (coordinates, hashtags, per-person budget, transport instructions, and 2 Thai phrases).

  * `change_slot_transport`: Switches a slot's transport mode (e.g., *"Switch to Anywheel bicycle"*, *"Take MuvMi EV Tuk-Tuk instead of walking"*, *"Use BTS/MRT to beat Bangkok traffic"*, or *"Take a Tuk-Tuk and teach me how to bargain the fare"*).

  * `add_custom_thai_phrase`: Adds a requested situational phrase to any slot.

#### 14. `runVendorRoleplay` (`action`)

* **Purpose:** Simulates a Thai market vendor, Tuk-Tuk driver, boat ticket seller, or street food auntie so the tourist can practice bargaining or ordering in Thai before doing it in real life.

* **Inputs:** `{ thaiScript: string; situationLabel: string; userAttempt: string; history: { role: "user" | "assistant"; content: string }[] }`

* **Output:** `{ vendorThaiReply: string; vendorPhonetic: string; vendorEnglishMeaning: string; coachFeedback: string }`

### Module E: ElevenLabs Native Thai Audio & Pronunciation (`convex/actions/voice.ts`)

*Qualifies for **ElevenLabs Track** & **Mexty.ai Track**.*

#### 15. `getOrGenerateAudio` (`action`)

* **Purpose:** Generates native Thai speech for any venue phrase or driver/ticket phrase via ElevenLabs TTS (`eleven_v4_turbo`), caches the MP3 in Convex File Storage, and returns a playable URL.

* **Inputs:** `{ tripId: v.id("trips"); phraseKey: string; thaiScript: string }`

* **Output:** `{ audioUrl: string }`

#### 16. `checkPronunciation` (`action` — Optional Stretch Feature)

* **Purpose:** Evaluates a short mic recording from the tourist using ElevenLabs Speech-to-Text (`scribe_v3`, `language_code: "tha"`).

* **Inputs:** `{ audioBase64: string; expectedThaiScript: string }`

* **Output:** `{ transcribedThai: string; isMatch: boolean; feedback: string }`

### Module F: Frontend Map, GPS, Currency & Accessibility Helpers (`src/lib/` & `src/hooks/`)

*Qualifies for **UX Polish** & **Mexty.ai Track**.*

#### 17. `useUserLocation` (`src/hooks/useUserLocation.ts`)

* **Purpose:** Tracks real-time browser GPS (`navigator.geolocation.watchPosition`) to display the pulsing cute tourist avatar anywhere in Thailand, plus a **`simulateDemoMove(lat, lng)`** toggle for indoor stage demos.

#### 18. `getCityIllustrationConfig` (`src/lib/mapThemes.ts`)

* **Purpose:** Configures the cute pastel illustrated map style and regional SVG landmarks based on `destinationCity` (e.g., *Chiang Mai* brick moat & mountains, *Bangkok* Chao Phraya river & golden prangs, *Phuket/Krabi* turquoise bays & limestone karsts, *Ayutthaya* ancient stupas) with warm illustrated CartoDB Voyager fallback tiles so every city in Thailand looks adorable out of the box.

#### 19. `formatDualCurrency` (`src/lib/currency.ts`)

* **Purpose:** Formats every per-person venue budget, transport fare, and remaining budget pill in both `THB` and the user's chosen `สกุลเงิน` (e.g., `฿40 (~$1.17 USD)` or `฿20 (~¥89 JPY)`).

#### 20. `calculateTripBudgetSummary` (`src/lib/currency.ts`)

* **Purpose:** Sums `budgetPerPersonTHB + transportFromPrev.costPerPersonTHB` across all currently selected slot options (`selectedOptionIndex`), compares against `trip.budget.perPersonTHB`, and returns `{ totalSpentTHB, remainingTHB, percentUsed, isOverBudget }`.

#### 21. `getTransportVisualMeta` (`src/lib/transport.ts`)

* **Purpose:** Maps each Thai transport mode (`Anywheel Bicycle`, `MuvMi EV Tuk-Tuk`, `Tuk-Tuk`, `BTS / MRT`, `Chao Phraya Boat`, `Chiang Mai Electric Tram`, `Songthaew`, `Grab / Bolt`, `Walk`) to distinct cute icons, badge colors, and quick-action labels (e.g., `Scan QR`, `Hop-Spot App`, `Haggle Fare`, `Tap Card`).

#### 22. `checkProximityArrival` (`src/lib/geo.ts`)

* **Purpose:** Haversine distance calculator (`meters`). Automatically pops up the arrival Thai card and ElevenLabs audio button when the tourist avatar moves within `120m` of a selected stop.

## 5. UI Layout & Vibe-Coding Component Tree (`src/app/`)

```
src/
├── app/
│   ├── page.tsx                        # Screen 1: Setup Form (Thailand City Picker, Currency สกุลเงิน, Budget/person, Optional Flight, Dates, Vibes, Thai Level, Accessibility Toggle + "1-Click Demo Trip")
│   └── trip/[tripId]/
│       └── page.tsx                    # Screen 2: Split-Screen Workspace
├── components/
│   ├── BudgetHeaderBar.tsx             # Live dual-currency per-person budget tracker + Exa sources popover + Thai mastery counter
│   ├── CuteThailandMap.tsx             # Cute pastel Thailand map (auto-centers on chosen city) + custom SVG pins (#Forest, #City, #Beach, #Temple, #Food) + route polyline + live GPS avatar + Top Search Bar
│   ├── SlotTop3Selector.tsx            # Time slot card with 3 selectable option tabs (⭐ Top Pick badge, hashtags, per-person budget, multi-modal transport & ticket/app guide)
│   ├── SituationalThaiCard.tsx         # Thai script, phonetics, tone guide, regional dialect bonus, ElevenLabs Play button, "Show Driver/Vendor" full-screen modal, "Practice" button
│   ├── ShowLocalModal.tsx              # High-contrast, extra-large full-screen flashcard (Mexty.ai inclusive design)
│   ├── VendorRoleplayModal.tsx         # Interactive bargaining/ordering practice modal
│   └── AiTripEditorDrawer.tsx          # Collapsible AI Chatbot Helper powered by editTripWithGrokChat

```

## 6. Step-by-Step Vibe-Coding Build Order (Beat the 3:30 PM Cutoff)

1. **Step 1 — Bootstrap & Schema (`15 mins`):**

   * Initialize fresh public repo + Next.js + Convex (`npx convex dev`).

   * Paste `convex/schema.ts` from Section 3.

2. **Step 2 — Backend Core (`40 mins`):**

   * Implement `convex/trips.ts` (Functions 1–7).

   * Implement `convex/actions/contextEngine.ts` (Functions 8–9) and `convex/actions/exaSearch.ts` (Functions 10–11).

   * Implement `convex/actions/grokAgent.ts` (Functions 12–14) with nationwide Thailand city awareness, Top-3 options per slot, and full Thai transit modes (`Anywheel`, `MuvMi`, `Tuk-Tuk`, `BTS/MRT`, `Songthaew`, `Boat`, `Grab/Bolt`).

3. **Step 3 — ElevenLabs Voice (`15 mins`):**

   * Implement `convex/actions/voice.ts` (Function 15) with Convex File Storage caching.

4. **Step 4 — Frontend Workspace (`45 mins`):**

   * Build `src/app/page.tsx` with Thailand city selector (`Chiang Mai`, `Bangkok`, `Phuket`, `Ayutthaya`, `Krabi`, or custom), currency selector (`USD`, `EUR`, `JPY`, `CNY`, `SGD`, `KRW`, `THB`), optional flight input, date/time picker, and **Accessibility Mode** toggle.

   * Build `CuteThailandMap.tsx` using `getCityIllustrationConfig` + `useUserLocation` with **"Demo GPS Hop"** button.

   * Build `SlotTop3Selector.tsx`, `SituationalThaiCard.tsx`, `ShowLocalModal.tsx`, and `AiTripEditorDrawer.tsx`.

5. **Step 5 — Demo Hardening & Submission (`3:00 PM – 3:15 PM`):**

   * Pre-run 1–2 trips before 3:15 PM so audio files and real Exa/Grok outputs are cached in Convex.

   * Update `README.md` crediting **Grok Bot**, **Exa**, **Convex**, **ElevenLabs**, and **Mexty.ai**.

   * **Stop pushing code at 3:15 PM** and submit your public repo & live URL well before the **3:30 PM** disqualification cutoff!