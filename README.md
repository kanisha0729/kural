# Kural (குரல்) - voice-first civic complaint assistant

Mobile-first web prototype for India Runs on Voice (Round 2, theme: Public infrastructure and civic services, Tamil Nadu).
A resident speaks a civic problem in Tamil, English or a mix. Kural extracts the issue, location and duration, asks one short question if something essential is missing, reads the complaint back, and only registers it after a spoken yes.

## Run it (one command)
    docker compose up
Open http://localhost:3000. No secret keys and no .env file are needed.

## Browser support
- Microphone: Chrome or Edge (uses the browser Web Speech API). Allow the microphone when asked.
- Spoken replies need a Tamil voice installed on the device. If there is none, Kural shows captions only and says so.
- Demo mode (the "Demo mode" panel) runs the whole flow without a microphone in any browser.

## What is simulated
Complaint registration, department assignment, SMS and status updates are simulated and stored in localStorage. Real submission, tracking and reopening would need integration with municipal systems.

## Flow
greet -> listen -> extract issue/location/duration -> ask for missing issue or location -> read back -> yes/no -> register demo ID (KRL-YYYYMMDD-NNNN) -> status -> "Is it fixed?" -> close or reopen.

## Handling problems
- 6 s of silence: spoken retry (twice), then a large Try again button.
- Confidence below 0.6: reads back what it understood and asks yes/no; never guesses.
- Locations are fuzzy-matched (Temple Road, Bus Stand Road, Market Street, Gandhi Nagar, Anna Nagar). Two close matches: asks which one. After 2 failed location questions: tap buttons.
- Tamil script, English and Romanised Tamil (thanni, kuppai, vilakku) are understood. Recognition starts in ta-IN and switches to en-IN when the user speaks mostly Latin letters.
- Tapping the mic while Kural speaks interrupts it.

## Files
public/index.html, style.css, logic.js (parsing), app.js (flow and UI), docker-compose.yml (nginx serves ./public on port 3000).

## Location
Kural collects the area or landmark, the district and the state by voice (any place the speaker names). "Use my GPS location" (browser permission needed) fills in the exact position and address. A map pin comes from the GPS fix or is matched from the spoken address via OpenStreetMap (no keys; needs internet). Map pins from spoken addresses are approximate and labelled as such.

## Optional AI mode
Paste a Gemini API key in the AI mode panel to understand any wording. The key stays in the browser (localStorage) and is never stored in the repo. Without a key, Kural uses keyword and place detection.
