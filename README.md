# Consent-Based Location Sharing

This repository is a consent-only location-sharing prototype. It does not infer locations from phone numbers and does not use carrier, SS7, IP, GPS-injection, or device-compromise techniques.

## Safe scope

- Both the sharing device and recipient must provide informed consent.
- Location access is requested only after an affirmative user action.
- Shares expire automatically and can be revoked immediately.
- The prototype stores session state only in the browser and does not transmit or publish locations.

## Run locally

Browser geolocation requires a secure context. Run the app through localhost:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080`.

## Test

```sh
npm test
```
