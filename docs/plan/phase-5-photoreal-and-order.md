# Phase 5 — Photoreal hybrid and order

> **The plan (p. 21):** "Opt-in Tier 2 cloud render on a captured frame; "bring to me"/order action. Gate: end-to-end from pick to order."

| | |
|---|---|
| Where | The Mac side first, then the glass (p. 20). |
| Tracks | A (`apps/closet`), C (cloud render proxy, p. 8), D (`services/tryon`, order webhook, p. 8), by folder, from CLAUDE.md. *Status 2026-12-08:* `services/tryon` is removed; the try-on phase plans its own. |
| Starts after | Mac side: Phase 0's gate. On the glass: Phase 4's gate (p. 20). |
| Unblocks | Phase 6 (p. 20). |

The roadmap figure words this phase "Opt-in cloud render of one captured frame; bring-to-me and order actions" (p. 20). The rules every board follows are in [Rules every section follows](README.md#rules-every-section-follows).

**Owner decision, 2026-12-08:** the photoreal render (items 1 to 3) moves to the try-on phase, planned later ([README](README.md#sections)). With no store yet, Order and Bring It to Me send the item's link to the phone (decision 21). *Status 2026-12-17:* not built: the board's items carry no link (`apps/closet/src/board.ts`), so what each item's link is waits on the owner.

## Mac side (no device)

1. **Tier 2 render.** "Tier 2 tooling: a hosted render such as Decart for the photoreal pass on a single captured frame" (p. 15). The tier table's Tier 2 row: how it runs "Diffusion / VITON-style render, or a real-time cloud service"; realism "Photorealistic"; cost / latency "Seconds per frame, or cloud GPU + bandwidth + a privacy tradeoff"; fit for this chip "Not local on this chip" (p. 14). `services/tryon` is the "photoreal render proxy (Python)" (p. 7); the stack lists it among the "Backend services | Python (FastAPI) | Catalog, weather proxy, render proxy; quick to build, clean OpenAPI", and the render itself as "Python + a hosted model", "Only the photoreal frame render, off-device" (p. 10).
2. **The hybrid.** "Tier 1 gives the live "it follows me" feel; when the shopper wants the photoreal look, capture one frame and send it to Tier 2" (p. 15).
3. **Opt-in, per use.** "Treat Tier 2 as opt-in per use, since it is the only step that leaves the device" (p. 15).
   Not on the device: "Real-time photoreal try-on on-device. Established as not feasible on this chip. Treat Tier 2 as cloud/hybrid only" (p. 24).
4. **Order.** "The "bring it to me" / order action is simple e-commerce once a garment and image are chosen" (p. 15). Track D's scope includes the "order webhook" (p. 8); the roadmap figure lists "order APIs" (p. 20).

## On the glass

5. **Wire the board's buttons end to end.** The Closet board has "Bring It to Me and Order" (p. 12). "No touch. The glass has no touchscreen, so every action on a board must be reachable from the phone remote" (p. 13); the phone remote is "the primary input, not an accessory" (p. 6).

## Gate

"end-to-end from pick to order" (p. 21).

## Research that bears on this section

Details, URLs and quotes: [docs/research/findings.md](../research/findings.md).

**Changes or contradicts the plan**

- **Decart's try-on models take video, not one frame.** Lucy VTON takes the live camera stream over WebRTC, or an uploaded video in batch mode; no single-image try-on endpoint is documented. Decart's one single-image route is lucy-image-2, an image-editing model (one image, a prompt and an optional reference image, over REST), which Decart files under image editing, not try-on; its docs name "Clothing Changes" as its best-performing edit type, and the verifier concludes that the plan's capture-one-frame step can use Decart through lucy-image-2 without WebRTC or continuous streaming. How well it reproduces a given garment is not documented. Decart's native Android SDK needs Android 7.0, so a realtime route on this unit would need WebRTC and camera access inside the bundled engine. ([VIS-06](../research/findings.md#vis-06), with its verifier note)
- **Decart's terms.** The API terms allow Decart to use inputs and outputs for training and treat them as not confidential. A data processing agreement limits personal data to providing the service, but the API terms rank above it, so whether frames of a person may be used for training is unclear; no fixed retention period is given. The terms also allow use "only for business and professional purposes", not personal or household use, which may exclude a home mirror. The plan's opt-in and "privacy tradeoff" wording (pp. 14-15) does not cover any of this. ([VIS-23](../research/findings.md#vis-23), with its verifier note)

**Facts the build needs**

- Decart prices Lucy VTON at $0.02 per second in realtime and its image-edit model at $0.01 to $0.02 per image, and its terms allow price changes at any time. The tryon-examples repo is a set of Next.js examples on `@decartai/sdk` that open the camera and a WebRTC connection in the browser. ([VIS-21](../research/findings.md#vis-21), [VIS-22](../research/findings.md#vis-22))
- VITON-HD's code, models and dataset are non-commercial only (CC BY-NC 4.0), so an order flow cannot run on its weights. ([VIS-20](../research/findings.md#vis-20))

**From the follow-up round**

- **A single-frame Tier 2 provider.** Decart lists its try-on models only as realtime and video; its one image model is a general editor ([FUP3-34](../research/findings.md#fup3-34), [FUP3-53](../research/findings.md#fup3-53)). FASHN's Try-On v1.6 API takes one person image and one garment image and returns try-on images, at about 5 to 17 s per image by its own table ([FUP3-35](../research/findings.md#fup3-35)).
- **Checkout on a mirror with no touchscreen.** A Shopify Storefront cart exposes a `checkoutUrl`, but Shopify sends buyers to its web checkout for payment and address, which implies a handoff to the phone (the remote or a QR code); the finding says the gate should name that step. ([FUP3-29](../research/findings.md#fup3-29))
- **The store before the spec freeze, and "Bring It to Me".** Store APIs differ in shape (Shopify's Storefront cart and webhooks, WooCommerce's Store API), so either the store is picked before Phase 0 freezes the specs, or the specs are made store-neutral with an adapter per store. "Bring It to Me" needs a definition before the order spec freezes. ([FUP3-28](../research/findings.md#fup3-28), [FUP3-33](../research/findings.md#fup3-33))

## Not settled by the plan

- **The store behind Closet.** Open: "Your pick, before Phase 5" (p. 2). The plan says the board carries "[YOUR STORE] and [PRICE] placeholders" (p. 2); the live Closet board shows [PRICE] only (board read 2026-12-07).
- **Specs frozen before the store is chosen.** The service specs are frozen at Phase 0's gate, "contracts frozen" (p. 21), but the store behind Closet is "Your pick, before Phase 5" (p. 2); the plan does not say how the catalog and order specs are frozen before the store that shapes them is known.
- **What "Bring It to Me" does.** The plan groups it with order as "simple e-commerce" (p. 15) and does not describe it further.
- **How the shopper opts in.** Tier 2 is "opt-in per use" (p. 15), "the one optional cloud render the user explicitly triggers" (p. 11), but neither the Closet board ("Live camera view; four categories of four items; five colours; sizes XS to XL; Bring It to Me and Order", p. 12) nor the phone remote board ("Touch surface; Back, Home, Play/pause and Voice; Open Closet; volume", p. 13) has a control for it; the live boards (read 2026-12-07) have none either.
- **The Tier 2 provider.** Decart is named as an example ("such as", p. 15); no provider is chosen. The tier table allows "a real-time cloud service" (p. 14), while the tooling line and the hybrid name "a single captured frame" and "capture one frame" (p. 15).
- **Where the order webhook lives.** Track D's scope lists an "order webhook" (p. 8) and the roadmap figure "order APIs" (p. 20), but the scaffold's services are catalog, tryon and weather-proxy (p. 7); none is named for orders.
- **Which track owns the render proxy.** The tracks table puts the "cloud render proxy" in Track C's scope (p. 8), but the proxy lives in `services/tryon` (p. 7), and CLAUDE.md gives `services/` to Track D and tells each track to "Stay inside its folders".
