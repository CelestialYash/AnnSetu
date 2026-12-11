# AnnSetu

Surplus food from kitchens to the people who need it, before it stops being safe to eat.

Restaurants, hostels, canteens and caterers post leftover food. Verified NGOs nearby reserve only the plates they need, and the rest stays open to others. If no NGO reserves it in time, nearby volunteers are alerted to collect it and drop it at a verified NGO or community fridge.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

No keys or backend needed. Data lives in the browser (localStorage) and syncs live between tabs. Each tab keeps its own sign-in, so you can be the provider in one tab and an NGO in another.

Demo data resets to a fresh state when the storage format changes. Demo accounts (password `demo1234`): `provider@demo.in`, `ngo@demo.in`, `ngo2@demo.in`, `volunteer@demo.in`, `admin@demo.in`. The sign-in page has one-click buttons for each.

The **Demo tools** button (bottom left) skips the shared clock ahead, switches person and resets the data.

## Features

| Feature | Where |
|---|---|
| Registration with OTP for providers (FSSAI licence), NGOs (registration number, daily need) and volunteers (ID, vehicle, travel radius) | `src/pages/Auth.jsx` |
| Admin approves NGOs and volunteers before they can reserve | `src/pages/Admin.jsx` |
| Food listing with plates, diet, allergens, cooking time, storage and pickup window | `src/pages/NewListing.jsx` |
| Safety rules: food past its safe window can't be posted, and the pickup deadline is capped | `safety()` in `src/lib/logic.js` |
| **Partial claims**: NGO sets its daily need (in meals) and reserves only that much; the rest goes live again and nearby NGOs are re-alerted | `reserve()` in `src/lib/store.js` |
| Matching: ranks listings by distance, urgency and how much of the NGO's need each covers; hides ones it can't reach in time | `matchListing()` in `src/lib/logic.js` |
| **Volunteer fallback**: after 20 min (or 40% of the window) with plates left, volunteers within their radius are alerted; they must pick a drop-off NGO | `runMaintenance()` in `src/lib/store.js` |
| QR pickup pass, verified by the provider (camera scan or typed code) | `src/components/Pass.jsx`, `src/components/Listing.jsx` |
| Condition checklist before food counts as delivered; failures are flagged to the provider and admin | `src/pages/MyPickups.jsx` |
| No-shows release their plates after 45 minutes | `runMaintenance()` |
| **Top donors leaderboard** with badges, counted only by meals actually delivered | `src/pages/Impact.jsx` |
| Impact dashboard: meals, kg saved, CO₂e avoided, 14-day chart | `src/pages/Impact.jsx` |
| **Messaging**: one thread per listing or request between kitchen and NGO/volunteer, quick replies, call button, inbox with unread counts | `src/components/Chat.jsx`, `src/pages/Messages.jsx` |
| **NGO food requests**: NGO asks for an amount by a time; nearby kitchens are alerted and can *Offer food*, which pre-fills the post form and reserves the NGO's share on posting | `src/pages/Requests.jsx`, `createListing()` |
| **Units**: list in plates, kg or packets; everything converts through meals so claims, matching and the leaderboard stay fair | `UNITS` in `src/lib/logic.js` |
| **Food photos**: up to 3 per listing, compressed in the browser before saving | `PhotoPicker` in `src/components/ui.jsx` |

## 3-minute demo script

1. **Tab A**: sign in as *Sahyadri Boys Hostel*. Post 40 plates of dal chawal (or use the one already listed).
2. **Tab B**: sign in as *Annapurna Food Bank* (need: 25). The dal chawal ranks near the top. Reserve: the slider defaults to 25, and the share bar shows the other 15 staying open. Tab A updates live: "15 plates still available".
3. **Tab B**: switch to *Sneh Shelter Home* with Demo tools. It sees exactly 15 plates left.
4. **Tab A**: in *Post food*, set the cooking time to 4 hours ago and storage to room temperature. Posting is blocked, which shows the safety rules are enforced.
5. **Tab A**: *Confirm a pickup* and type Annapurna's pass code. **Tab B** (Annapurna, *My pickups*): tick the condition checks and mark it delivered. The leaderboard and impact numbers go up.
6. Contact: as Annapurna, press *Message* on a listing and ask a question. Switch to the hostel: *Messages* shows an unread badge; reply with a quick reply.
7. Requests: as the hostel, open *NGO requests* and press *Offer food* on Roti Ghar's request. The form is pre-filled; add a photo, switch to kg and post. Roti Ghar's share is reserved for them at once.
8. Volunteer fallback: post a new listing, then use *Demo tools → +20 min*. Switch to *Meera Patil*: she has an alert, reserves the plates and picks a drop-off NGO.

## Moving to a real backend

All reads and writes go through `src/lib/store.js`, and all business rules are pure functions in `src/lib/logic.js`. To move to Firebase, re-implement `store.js` with Firestore: use a transaction in `reserve()`, and run `runMaintenance()` as a scheduled Cloud Function. Swap toasts for FCM push notifications.

Safety windows are a conservative rule of thumb based on common time-and-temperature guidance. Check them against FSSAI guidelines before real use.
