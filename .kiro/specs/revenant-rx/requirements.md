# Requirements — Revenant Rx

Requirements use EARS notation. Each acceptance criterion is stated as a condition–response pair:  
`WHEN <trigger> [AND <condition>], THE SYSTEM SHALL <behaviour>.`  
`IF <condition>, THE SYSTEM SHALL <behaviour>.`  
`WHERE <feature is active>, THE SYSTEM SHALL <behaviour>.`

---

## 1. Form — data entry

**US-1** As a user I want to enter my medical profile so that the app can generate my card.

- **AC-1.1** WHEN the user opens the app for the first time, THE SYSTEM SHALL display an empty form with fields: Display Name, Date of Birth, Blood Type, Allergies (food), Allergies (drug), each allergy with a Severity selector, Medicines (repeating group: Name, Strength, Dose, Timing), Conditions, Emergency Contact, and Preferred Language.
- **AC-1.2** WHERE the form is displayed, THE SYSTEM SHALL associate a visible `<label>` with every input and select element.
- **AC-1.3** IF the user has previously saved data, THE SYSTEM SHALL pre-populate the form with that data on load.
- **AC-1.4** WHEN the user changes any field value, THE SYSTEM SHALL not auto-save until the user explicitly saves or generates the card.
- **AC-1.5** WHERE the form contains a medicine group, THE SYSTEM SHALL allow the user to add additional medicine rows and to remove any existing medicine row.

## 2. Save and persist

**US-2** As a user I want my data saved locally so that I do not have to re-enter it on future visits.

- **AC-2.1** WHEN the user presses Save (or Generate), THE SYSTEM SHALL write a JSON snapshot of the form state and the current UTC timestamp to `localStorage` under the key `revenant-rx.state`.
- **AC-2.2** IF `localStorage` is unavailable or write fails, THE SYSTEM SHALL display an error message and SHALL NOT silently discard the data.
- **AC-2.3** WHERE data is stored, THE SYSTEM SHALL store it in `localStorage` only and SHALL NOT transmit any field value over the network.

## 3. Card generation

**US-3** As a user I want to generate a printable wallet card from my data.

- **AC-3.1** WHEN the user presses Generate, THE SYSTEM SHALL encode the current form state into the canonical plain-text payload, generate a QR code from that payload, and render a card preview.
- **AC-3.2** WHERE the card is rendered, THE SYSTEM SHALL display all entered fields with bilingual (Japanese / English) labels.
- **AC-3.3** WHERE the card is rendered, THE SYSTEM SHALL display the QR code on the back face of the card.
- **AC-3.4** WHERE the card is rendered, THE SYSTEM SHALL display the date the card was generated in `YYYY-MM-DD` format.
- **AC-3.5** WHERE the card is printed, THE SYSTEM SHALL apply a print stylesheet that renders the card at credit-card size (85.6 mm × 54 mm), black text on white background, minimum 8 pt type, with a fold line between front and back.
- **AC-3.6** WHERE the card is printed, THE SYSTEM SHALL suppress all app UI elements (navigation, buttons, background, Halloween theme) and render only the card.

## 4. QR payload capacity

**US-4** As a user I want to know if my data is too long for a single QR code so that I can shorten it.

- **AC-4.1** IF the encoded payload exceeds the byte capacity of QR version 25 at error correction level M (1,273 bytes for byte mode), THE SYSTEM SHALL NOT generate a QR code and SHALL display a warning identifying which fields are longest.
- **AC-4.2** WHEN the payload fits within capacity, THE SYSTEM SHALL generate a QR code at the lowest version that accommodates the payload, up to version 25, at ECC M.

## 5. QR readability

**US-5** As a responder I want to scan the QR code with any phone camera and read the data without an app or internet connection.

- **AC-5.1** WHERE a QR code is generated, THE SYSTEM SHALL encode the payload as plain UTF-8 text, not as a URL, so that any native camera app can display the text.
- **AC-5.2** WHERE a QR code is generated, THE SYSTEM SHALL use byte mode encoding to support the full UTF-8 character range including Japanese characters.

## 6. Bilingual card

**US-6** As a responder who reads Japanese or English I want to understand the card labels without translation help.

- **AC-6.1** WHERE the card is rendered, THE SYSTEM SHALL display each field label in both English and Japanese, with the user's preferred language appearing first.
- **AC-6.2** WHERE a field has no value, THE SYSTEM SHALL omit that field's row from the printed card rather than printing an empty label.

## 7. Staleness reminder

**US-7** As a user I want to be reminded to reprint my card when it may be out of date.

- **AC-7.1** WHEN the user opens the app AND the saved snapshot is older than 90 days from the current date, THE SYSTEM SHALL display a prominent reminder to review and reprint the card.
- **AC-7.2** WHEN the user saves changes that modify any medicine field AND a previously generated card exists, THE SYSTEM SHALL display a reminder that the card should be reprinted.
- **AC-7.3** WHERE a reminder is displayed, THE SYSTEM SHALL provide a direct action to open the print dialog.

## 8. Offline / PWA

**US-8** As a user in a network outage I want the app to work fully without internet access.

- **AC-8.1** WHEN a service worker is registered AND the user subsequently opens the app with no network, THE SYSTEM SHALL serve all app assets from cache and display the app without any network request.
- **AC-8.2** WHERE the app is served over HTTPS, THE SYSTEM SHALL register a service worker and present a Web App Manifest so the browser offers installation.
- **AC-8.3** IF the service worker is not supported by the browser, THE SYSTEM SHALL degrade gracefully and still function online.

## 9. Accessibility

**US-9** As a keyboard-only user I want to use every feature without a pointer device.

- **AC-9.1** WHERE the app UI is active, THE SYSTEM SHALL ensure all interactive elements are reachable by Tab key and operable by Enter or Space.
- **AC-9.2** WHERE the app UI is active, THE SYSTEM SHALL meet WCAG 2.1 Level AA contrast ratios for all text and UI components.
- **AC-9.3** WHERE the card is printed, THE SYSTEM SHALL meet WCAG 2.1 Level AAA contrast ratios (black on white satisfies 21:1).

## 10. Disclaimer

**US-10** As a user I want to know that the app does not give medical advice.

- **AC-10.1** WHERE the app is displayed, THE SYSTEM SHALL show a persistent, visible disclaimer stating that the app does not provide medical advice and that the user is responsible for the accuracy of all entered content.
- **AC-10.2** WHERE the card is printed, THE SYSTEM SHALL include a brief disclaimer line on the card (e.g. "This card does not constitute medical advice.").

## 11. Reset

**US-11** As a user I want to clear all my data from the device.

- **AC-11.1** WHEN the user activates the Clear All Data action AND confirms the destructive action in a confirmation prompt, THE SYSTEM SHALL remove the `revenant-rx.state` key from `localStorage` and reset the form to its empty state.
- **AC-11.2** IF the user dismisses the confirmation prompt, THE SYSTEM SHALL take no action.
