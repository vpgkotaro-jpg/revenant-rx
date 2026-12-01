# Revenant Rx — product brief (input for Kiro)

Hackathon: Kiroween 2026, category **Resurrection** ("bring dead technology back to life with modern innovation").

## The dead technology
The paper medicine notebook and the folded wallet emergency card. In Japan, after the 2011 earthquake and again after the 2024 Noto earthquake, people who had their medication list on paper could get the right refill at shelters, while phone-only records were useless when batteries died and networks went down. Paper never went away for a reason, but it was left behind: handwritten, hard to read, monolingual, never updated.

## What we build
A small offline-first web app that brings the paper card back, upgraded:
1. A form for: display name (optional), date of birth (optional), blood type (optional), allergies (food and drug, with severity), current medicines (name, strength, dose, timing), conditions, emergency contact, preferred language.
2. It generates a **printable wallet card** (credit-card size front and back, fold line, high contrast, bilingual Japanese/English labels so a responder who reads either can use it).
3. The card carries a **QR code that contains the data itself as plain text**, not a URL. Any phone camera can read it with no network and no app, and it still works if our website disappears.
4. Everything stays on the device: the data is kept in localStorage only, nothing is sent to any server, no analytics, no accounts.
5. It installs as a PWA and works with no connection after the first visit (service worker cache).
6. A "last updated" date is printed on the card, and the app reminds the user to reprint when the saved data is older than 90 days or after they edit a medicine.

## The Halloween costume
The app UI wears a resurrection theme: the old paper card "rises from the grave" (an animation of a torn, yellowed card being restored into a crisp new one when you press Generate), candlelight colors, a tombstone-shaped empty state ("Here lies your medication list. Last seen: never."). But the **printed card itself is never spooky**: it must be plain, black on white, large type, readable by a tired responder in a dark shelter.

## Constraints
- Static site: plain HTML, CSS and vanilla JavaScript ES modules. No framework, no build step, no backend, no API keys.
- Deploy target: Netlify (static).
- Accessibility: keyboard usable, labels on every input, contrast AA in the app, AAA on the printed card.
- QR payload must fit in one QR code (version 25 or lower, error correction M). If the data is too long, warn the user and show what to shorten.
- Tests run with Node's built-in test runner. Use property-based tests (fast-check) for the payload encoder: encode → decode round-trips, payload size limits, and that no field can break the text format.
- License: MIT.
- Medical disclaimer: the app does not give medical advice; the user is responsible for the content.
