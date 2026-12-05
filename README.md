# NLB Seat Booking Plus

Replaces the NLB seat booking page (www.nlb.gov.sg/seatbooking) with a floor-plan seat booking tool for every NLB library with seat booking.
Pick the library from the header; set the one it opens with in Settings → Default library.

## iPhone (userscript)

1. Install the free **Userscripts** app from the App Store, then turn it on in Settings → Apps → Safari → Extensions, allowed on `nlb.gov.sg`.
2. In Safari, open
   https://raw.githubusercontent.com/lgf2111/nlb-seatbookingplus/userscript/nlb-seatbookingplus.user.js
   then tap the Userscripts icon in the address bar and choose **Install**.
3. Open https://www.nlb.gov.sg/seatbooking/

Every push to `main` builds a new version; the Userscripts app picks it up when it checks for updates.
Saved profiles (switching accounts without signing in again) need cookie access, so they only work in the Chrome extension.

## Chrome extension

```bash
cd app && npm install && npm run build
```

Then load the `dist/` folder at `chrome://extensions` (Developer mode → Load unpacked).
