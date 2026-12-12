# Sawasdee design QA

**Final result: passed**

Source is the 1950 × 1404 travel-app reference attached to the request. Its three phone compositions informed the typography, image cards, pastel map and itinerary. The comparison used the travel dashboard, itinerary and map regions for the corresponding Sawasdee regions. The artwork and product copy are specific to the Thailand planner.

| Capture | Viewport | State |
| --- | --- | --- |
| [/tmp/sawasdee-qa.2etMR6/desktop.png](/tmp/sawasdee-qa.2etMR6/desktop.png) | 1440 × 990 CSS px and image px | Chiang Mai demo, day one |
| [/tmp/sawasdee-qa.2etMR6/mobile.png](/tmp/sawasdee-qa.2etMR6/mobile.png) | 390 × 844 CSS px and image px | Chiang Mai demo, day one |

Both app captures use device scale factor 1. The reference is a multi-screen composition with unknown device density. Comparisons use the visible content regions and their hierarchy.

## Review

- **Typography and copy.** Manrope headings and DM Sans controls carry the reference’s geometric style. Noto Sans Thai gives phrase cards a legible Thai typeface. Display text leads the composition and the app names its actions directly.
- **Layout and spacing.** The desktop grid places the destination and itinerary beside a compact map and coach. Mobile stacks the destination and itinerary and keeps the map, coach, budget and assistant in bottom navigation. Rounded cards and the internal timeline spacing carry the reference’s rhythm.
- **Palette.** Lavender, butter yellow and peach distinguish the stops. A deep ink treatment gives actions and selected controls clear contrast.
- **Imagery.** Generated Chiang Mai travel photography uses the reference’s photo-led framing. The compact map shows live tiles and a route overlay, with readable attribution.
- **Resolved findings.** The first desktop capture showed an API-key notice on the tiles. The revised capture shows Chiang Mai streets, map labels and the itinerary route. The initial floating assistant could cover itinerary controls. It now sits in the desktop header and mobile bottom navigation.

The desktop and mobile checks exercised option switching, budget and coach updates, nearby search, the arrival flashcard, mastery, text practice, trip editing, persistence and trip setup.

## Account and discovery update

- Reviewed the 390 × 844 sign-in and Trip ideas dialogs and the 1440 × 990 trip workspace and currency dropdown. The updated layout uses shorter headings, softer type weights and coordinated dropdowns. The mobile Trip ideas capture is at `/tmp/sawasdee-qa.2etMR6/trip-ideas-mobile.png`.
- On the Convex development deployment, two synthetic accounts exercised sign-up and private trip access. The first account retained its selected stop and mastery after reload and signed out and back in. The second account could not open the first account's trip.
- On a separate local Convex deployment, provider fixtures exercised sourced recommendations, map search, Thai audio playback and storage reuse, transcription, and Grok itinerary, chat and roleplay. The live provider variables were absent from the development deployment at verification time.
