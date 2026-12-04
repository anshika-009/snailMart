# 🐌 SnailMart — UXpected Disaster

## Demo Video
https://drive.google.com/file/d/1ctDE5dlLKH1dWi6lu-5OiHUbD1BpoIeg/view?usp=sharing

An intentionally terrible, frustrating, yet fully functional Blinkit/Zepto-style instant delivery web application built with **React**, **TypeScript**, **Tailwind CSS**, and **Three.js (`@react-three/fiber`)**.

> **Tagline:** *Delivery in 10 Hours (Hopefully)*

## Features Implemented

1. **Snail-Shell Queue & Cookie Jar™**
   - The original 3D snail-shell waiting room (move the mouse too fast and progress drops, 99% betrays you twice) — still fully functional.
   - A cookie preference centre where each checkbox click has a 1-in-3 chance of also flipping a random *other* one, `Accept All`/`Reject All` swap labels every 1.1s, buttons unlock only after scrolling a postage-stamp legal box, the whole jar slowly shrinks, and a 3-step "are you sure" ends in consent regardless.
2. **Moving-Cup 3D Biscuit Dipping CAPTCHA**
   - A 3D teacup drifts side-to-side while you hold to dip a 3D biscuit.
   - **Inverted Verification Rule:** Exact match = **Human detected (Rejected)** and shrinks the dip button on each failure. Dipping **lesser or more** = **Robot detected (Allowed in)**.
3. **Button Verification (with Red Decoy) & Stricter Scroll Police**
   - Clicking key actions requires hitting a moving green dot 3 times while avoiding a pulsing red `RESET` decoy.
   - Scrolling locks after `90px` and freezes the page exactly where you stopped (the Scroll Police modal appears right there); each Scroll Permit (typed as `pLeAsE pRetTy PlEaSe`, case-sensitive) grants `60px`.
4. **Name Verification & Triple-Format Password + Roman Numeral (3D Dustbin)**
   - Ridiculous Name CAPTCHA + password required **normally** (must include Roman numeral `I`, `V`, or `X`), **backwards**, and in **alternating uppercase**. Mistakes dump into an animated **3D Dustbin**.
5. **In-Place 3D Electronics Explosion & Escalating Screen Collapse**
   - Dropping electronics into the 3D Basket triggers the water splash → short circuit → shrapnel explosion and a `+₹75 Bomb Disposal Fee`.
   - Every explosion makes the page **more** crooked than the last (rotation accelerates: 3.2°, 8.6°, 16.5°…), plus skew, shrink, drift, an off-axis pivot, a springy overshoot, and growing blur. The old "Fix Tilt" button is now a tiny `Straighten` button that makes it worse and costs `+₹12`.
6. **Halfway-Falling Cosmetics & Sticky Screen Splatters**
   - Dragging a cosmetic item toward the 3D Basket causes it to slip from your cursor halfway, tumble downward, throw a liquid-style splash of the product across the whole screen (one textured splash, coloured splashes and droplets in the product's colour) — permanent, cannot be wiped off, and upgrade to a `+60%` Drop-Proof Filled edition.
7. **Mouse Speeding Tickets, Reverse Filters, Surge Ticker & Emotional Blackmail**
   - Moving the cursor too fast triggers a `🚔 MOUSE SPEEDING TICKET (+₹9)` (stricter limit, 5s cooldown)..
   - `"Under ₹100"` filter shows `₹500+` items; `"₹500 & Above"` shows `≤ ₹100` items; grid auto-shuffles every 9 seconds.
   - Junk food auto-adds forced healthy greens; cart has mutually-sabotaged fee checkboxes, a tip slider that snaps back up below 15%, dodging `Empty Cart`, and crying 3D item blackmail.
8. **Checkout Fine Print + Phone Precision Slider + Purchase Loop + Exit Interrogation**
   - Must scroll to the bottom of fine print, dial your 10-digit phone number via a `6000000000–9999999999` slider, survive `"Are you sure?"` → `"Please reconsider."` (no going back after hovering once), and complete `"Confirm submission"` → `"Confirm the confirmation"` → `"Approve the final submission"`.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
