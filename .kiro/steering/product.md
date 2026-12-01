# Product — Revenant Rx

## Purpose

Revenant Rx is an offline-first web app that generates a printable wallet-sized emergency medication card. The user enters their medical profile once; the app produces a bilingual (Japanese/English) card carrying a QR code that encodes the data as plain text. Any phone camera can read it without network access or a third-party app. If the website disappears, the QR code remains readable forever.

The dead technology being revived is the handwritten paper medicine notebook and folded wallet emergency card — still used in Japanese disaster shelters because paper survives when phone batteries die and mobile networks fail. Revenant Rx brings that card back as something a person will actually keep up to date and can reprint in two minutes.

## Target users

- People with ongoing prescriptions or chronic conditions who want a readable backup in emergencies.
- Carers managing medication records for a family member.
- Responders and pharmacists at disaster shelters who must read the card quickly, possibly in low light, possibly without English.

## What the app does

1. Presents a form collecting: display name (optional), date of birth (optional), blood type (optional), allergies (food and drug, each with severity), current medicines (name, strength, dose, timing), conditions, emergency contact, and preferred language.
2. Encodes all entered fields into a plain-text QR payload and renders a print-ready wallet card (credit-card size, front and back, fold line).
3. Card labels are bilingual Japanese/English so a responder who reads either language can use it without help.
4. Stores data in localStorage only. Nothing leaves the device.
5. Displays the date the card was last generated and reminds the user to reprint when data is older than 90 days or when a medicine field has changed since the last print.
6. Installs as a PWA; works fully offline after the first visit.

## Halloween / Resurrection theme

The app UI uses a resurrection aesthetic: candlelight palette, an animation of a torn yellowed card being restored when the user presses Generate, a tombstone-shaped empty state. This theme applies only to the web UI. The printed card is plain black on white.

## Non-goals

- **No medical advice.** The app displays a disclaimer that the user is responsible for all content. It does not validate, interpret, or suggest changes to any medical information.
- **No server.** There is no backend, no database, no API, no analytics, no account system, no network request after the initial page load.
- **No third-party QR reader required.** The QR payload is plain text, readable by any native camera app.
- **No prescription management.** The app is a card generator, not a medication tracker or reminder system.
- **No multi-device sync.** Data lives in one browser's localStorage; syncing across devices is out of scope.
