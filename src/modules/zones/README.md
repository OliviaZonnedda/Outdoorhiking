# Zones module

Shows the zones and the client's map image from the admin's **Map** page, and gives the hiker a visual music indicator. The data comes from Supabase; the admin repo's `supabase/migrations/001_follie_zones.sql` adds it.

## What the hiker sees and hears

- **Zones**: each soundwork's drawn area, filled in its own colour. Landmarks and radius circles are never drawn.
- **Map image**: the active illustrated park map, stretched over its 4 corners, under the zones.
- **Which soundwork plays**: still the radius around the soundwork's point (not the zone). When the hiker is inside the radii of several soundworks, the one with the **highest priority** (lowest `priority` number, set by dragging in the admin) plays. With equal or missing priority it falls back to the nearest, as before. See `playsBefore()` in `soundWorks/useProximitySoundwork.ts`.
- **Music indicator** (accessibility): a music icon in the soundwork sheet's header that grows (half size at the radius edge, full size at the landmark) and pulses faster as the hiker gets closer. It follows the same volume as the audio and fades out when paused. Screen readers hear "Muziek speelt, N procent luid".

## Files

| File | What it does |
| --- | --- |
| `types.ts` | `SoundworkZone`, `MapOverlay`, `LngLat` (always `[lng, lat]`) |
| `useMapZones.ts` | `useSoundworkZones()` loads `id, area, color, priority` of every soundwork once. `useMapOverlay()` loads the active map image (or null). `withPriority(soundworks, zones)` adds `priority` to the soundworks for the proximity player. Both hooks only log a warning on error, so the map still works before the migration has run. |
| `ZoneLayers.tsx` | `<ZoneLayers zones overlay />`, to render inside `<Map>` **before** `<UserLocation>`. The zones source is always mounted so the layer order stays: base map → map image → zones → hiker / track line / pins. |
| `ProximityIndicator.tsx` | `<ProximityIndicator level={0..1} playing />`. Uses React Native `Animated` (native driver) and the Ionicons `musical-notes` icon that the app already ships. |

## Where it's hooked in

- `dashboard/pages/mapPage/MapPage.tsx`: loads zones and the map image, renders `<ZoneLayers>`, passes `withPriority(...)` to `useProximitySoundwork`.
- `soundWorks/SoundworkSheet.tsx`: renders `<ProximityIndicator level={volumeTarget} playing={status.playing} />` in the header.
- `soundWorks/types.ts`: `SoundworkMapItem.priority?` (optional, so the onboarding walk keeps working without it).

The onboarding walk (`onboarding/pages/WalkPage.tsx`) is unchanged: it keeps the nearest-wins rule and shows no zones.
