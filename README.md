# AnnSetu

**Surplus food, shared in time.** AnnSetu ("food bridge") connects restaurants, hostels, canteens and caterers that have safe, untouched leftover food with verified NGOs and volunteers nearby, so the food reaches people before it stops being safe to eat.

![AnnSetu landing page](docs/screenshots/landing.png)

## The problem

Kitchens throw away good food every night because they can't find anyone to take it quickly. Shelters and community kitchens nearby don't know the food exists. Most redistribution tools either ignore food safety or treat a 40-plate batch as all-or-nothing, so a small NGO that needs 25 plates can't take part.

## How AnnSetu works

1. **Post.** A kitchen lists the dish, quantity (plates, kg or packets), photos, allergens, when it was cooked and how it's stored. The app works out how long the food stays safe and caps the pickup deadline to that.
2. **Match.** Verified NGOs nearby get an alert. Listings are ranked by distance, time left and how much of each NGO's daily need they cover. An NGO reserves **only what it needs**. The rest goes straight back on offer, and other NGOs are alerted again.
3. **Fall back to volunteers.** If food is still unclaimed after 20 minutes (or 40% of the pickup window), registered volunteers nearby are alerted. They collect it and drop it at a verified NGO or community fridge.
4. **Hand over.** The collector shows a QR pickup pass. The kitchen scans it (or types the code) to confirm the handover.
5. **Count.** The collector checks the food's condition, then marks it delivered. Only delivered food counts towards impact and the leaderboard.

NGOs can also **ask for food** before anyone has posted it. Kitchens nearby see the request and can press *Offer food*, which reserves the NGO's share as soon as the listing goes live.

## Screenshots

| | |
|---|---|
| ![NGO feed ranked by match](docs/screenshots/ngo-feed.png) | ![Reserving part of a batch](docs/screenshots/reserve.png) |
| **NGO feed.** Food ranked by distance, urgency and need, with photos and a bar showing how each batch is split. | **Partial claims.** Take 25 of 40 plates; the striped section previews your share and the rest stays open. |
| ![Kitchen dashboard](docs/screenshots/provider-dashboard.png) | ![Posting surplus food](docs/screenshots/post-food.png) |
| **Kitchen dashboard.** Live listings, who is on the way, and NGO requests nearby. | **Posting food.** Units, photos and allergens, with a live safety check that blocks food past its safe window. |
| ![Messages](docs/screenshots/messages.png) | ![Public impact page](docs/screenshots/impact.png) |
| **Messages.** One conversation per listing or request, with quick replies and a call button. | **Impact.** People fed, food kept out of landfill and CO₂ avoided, counted only from delivered food. |

## Features

**For kitchens**
- Post surplus in under a minute, in plates, kg or packets, with up to three photos
- Split one batch across several NGOs automatically
- See NGO requests nearby and answer them with one click
- Confirm each pickup by scanning the collector's QR pass
- Track meals delivered, rank and badge (Bronze, Silver, Gold) on the top donors leaderboard

**For NGOs**
- Set how many meals you need today; the feed ranks food by how well it fits
- Reserve only your share (at least 5 plates or 2 kg, so leftovers stay worth collecting)
- Message a kitchen before reserving ("Is it still hot?") or call them directly
- Post a request when nothing suitable is listed

**For volunteers**
- Alerted only when no NGO has stepped in, within a travel radius you choose
- Pick a verified NGO or community fridge to drop the food at

**Trust and safety**
- Phone OTP at sign-up; kitchens give a 14-digit FSSAI licence number
- An admin approves NGOs (registration number) and volunteers (government ID; only the last 4 digits are stored) before they can reserve
- Food past its safe window can't be posted, and every listing needs a hygiene declaration
- Reservations are released after 45 minutes if nobody arrives
- Collectors check look, smell, temperature and packaging before serving; failed checks alert the kitchen and the admin

## Rules the app enforces

| Rule | Value |
|---|---|
| Safe window after cooking | 2 h at room temperature, 6 h kept hot (above 60°C), 24 h refrigerated, 48 h sealed |
| Minimum safe time left to post | 30 minutes |
| Volunteer alert | After 20 minutes unclaimed, or 40% of the pickup window, whichever is sooner |
| Reservation hold | 45 minutes |
| Minimum share | 5 plates, 2 kg or 5 packets (or whatever is left, if less) |
| NGO alert radius | 12 km |
| Match score | 40% distance, 35% urgency, 25% how much of the NGO's need it covers |
| Unit conversion | 1 plate = 1 meal ≈ 350 g; 1 packet = 1 meal ≈ 400 g |
| CO₂e avoided | 2.5 kg per kg of food saved |

The safe windows are a conservative rule of thumb based on common time-and-temperature guidance. Check them against FSSAI guidelines before real-world use.

## Run it locally

You need Node.js 18 or later.

```bash
git clone https://github.com/CelestialYash/Adhvit-Hackathon.git
cd Adhvit-Hackathon
npm install
cp .env.example .env   # then fill in your Firebase web config
npm run dev
```

Open http://localhost:5173. Data lives in Firebase (Firestore), so every browser and phone sees the same listings live, and nothing is lost when a browser is cleared. Each tab keeps its own sign-in, so you can be a kitchen in one tab and an NGO in another and watch updates arrive instantly.

### Firebase setup

1. Create a Firebase project and register a web app. Copy its config values into `.env`.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. Create a **Firestore** database.
4. In **Firestore → Rules**, paste the contents of [`firestore.rules`](firestore.rules) and publish. (Or run `firebase deploy --only firestore:rules` with the Firebase CLI.)

The first time anyone signs in with a demo account, the demo data is loaded into Firestore and that demo person's sign-in is created automatically.

### Android app

The Android app is the same React app wrapped with [Capacitor](https://capacitorjs.com), so it shares the website's code and Firebase data. On Android it adds an app icon and splash screen, remembers your sign-in, handles the hardware back button, shows phone notifications for new alerts while the app is in the background, and opens Google Maps for directions to the kitchen or drop-off point.

You need Android Studio (with an Android SDK) and JDK 21.

```bash
npm run android        # build, copy into the Android project and open Android Studio, then press Run
npm run android:apk    # or build an installable APK from the command line
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Copy it to any Android phone to install it (allow installs from unknown sources). After changing the web code, run `npm run android:sync` to update the app.

### Demo accounts

All use the password `demo1234`. The sign-in page has a one-click button for each.

| Role | Email | Account |
|---|---|---|
| Kitchen | `provider@demo.in` | Sahyadri Boys Hostel |
| NGO | `ngo@demo.in` | Annapurna Food Bank |
| NGO | `ngo2@demo.in` | Sneh Shelter Home |
| Volunteer | `volunteer@demo.in` | Meera Patil |
| Admin | `admin@demo.in` | Platform admin |

The **Demo tools** button moves the clock forward (to trigger volunteer alerts, no-shows and expiry), switches person, and resets all data.

## 3-minute demo

1. **Tab A:** sign in as *Sahyadri Boys Hostel*. Its dal chawal listing (40 plates) is live.
2. **Tab B:** sign in as *Annapurna Food Bank* (needs 25 meals). Press *Message* on the dal chawal and ask a question. Tab A shows an unread badge on *Messages*; reply with a quick reply.
3. **Tab B:** press *Reserve*. The slider defaults to 25 and the bar shows 15 staying open. Tab A updates live.
4. **Tab B:** switch to *Sneh Shelter Home* in Demo tools. It sees exactly 15 plates left.
5. **Tab A:** in *Post food*, set the cooking time to 4 hours ago and storage to room temperature. Posting is blocked.
6. **Tab A:** open *NGO requests* and press *Offer food* on Roti Ghar's request. The form is pre-filled; add a photo, switch to kg and post. Roti Ghar's share is reserved at once.
7. **Tab A:** *Confirm a pickup* with Annapurna's pass code. **Tab B** (as Annapurna, *My pickups*): tick the condition checks and mark it delivered. The impact numbers go up.
8. **Volunteers:** use *Demo tools → +20 min*, then switch to *Meera Patil*. She has an alert, reserves the food and picks where to drop it.

## Tech stack

| | |
|---|---|
| Frontend | React 19, React Router, Vite |
| Android app | Capacitor (native back button, notifications, status bar, splash screen) |
| Maps | Leaflet with OpenStreetMap tiles (no API key) |
| QR | `qrcode.react` to generate passes, `html5-qrcode` to scan them |
| Data | Firebase Firestore (live sync, offline cache) and Firebase Auth |
| Styling | Hand-written CSS with pastel colours per role, Bricolage Grotesque and Instrument Sans |

## Project structure

```
src/
  lib/
    logic.js         Business rules as pure functions: safety, matching, units, impact
    store.js         Every read and write: listings, claims, requests, messages, timers
    seed.js          Demo city (Pune), accounts, live listings and two weeks of history
  components/
    Shell.jsx        Sidebar layout, notifications, toasts, demo tools
    ui.jsx           Icons, share bar, timers, modals, photo picker
    Chat.jsx         Conversation thread and Message / Call buttons
    ImpactMeter.jsx  Animated gauge on the public impact page
    Listing.jsx      Listing details and QR pickup confirmation
    Pass.jsx         QR pickup pass
    MapView.jsx      Leaflet map
  pages/
    Landing, Auth, ProviderHome, NewListing, FindFood, MyPickups,
    Requests, Messages, Impact, Admin
```

## Moving to production

All business rules live in `logic.js` as pure functions, and all data access goes through `store.js`, which syncs with Firestore. Every change is written as one atomic batch, and the security rules accept a write only if it raises each document's `rev` by one, so two NGOs can't claim the same plates. To run it for real:

- Tighten the security rules: limit who can edit each document, hide phone numbers from public reads, and remove the delete rule used by *Reset demo data*.
- Run `runMaintenance()` (expiry, no-shows, volunteer alerts) as a scheduled job.
- Send alerts as push notifications (FCM) and SMS instead of in-app toasts.
- Store photos in object storage instead of the browser.
- Planned: kitchens upload required certificates (food licence, hygiene rating) for admin review.

---

Built for the Adhvit Hackathon, problem statement *Food Waste Tracking and Redistribution*.
