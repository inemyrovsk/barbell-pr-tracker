# Barbell PR tracker

Your personal records as a loaded barbell, like the mini PR barbells lifters keep on their desks.
Log a lift, the plates slide onto the bar, and a plate stand holds what you still need for your goal.
Post the result to your Instagram story in one tap.

**Open it:** https://inemyrovsk.github.io/barbell-pr-tracker/

<img src="screenshots/phone.png" width="300" alt="Bench press at 102.5 kg: a 3D barbell with black iron plates on bench uprights over a lifting platform"> <img src="screenshots/story.png" width="300" alt="Instagram story image: New PR, bench press 102.5 kg">

## What it does

- **Lifts**: bench press, squat, deadlift and overhead press, plus any lift you add.
- **Trophy shelf**: every lift as a mini barbell on one shelf, with your squat + bench + deadlift total.
- **Loaded bar**: your PR on the lift's own setup: a bench with uprights for bench press, a squat rack for squats
  and presses, the platform for deadlifts. Black iron plates or colour-coded competition bumpers, in kg (20 kg bar)
  or lb (45 lb bar).
- **2D or 3D**: a drawn view by default, or a real-time 3D scene you can turn with a sideways drag (the 3D library
  loads only when you pick it).
- **Plate stand**: set a goal and the stand holds the plates you still have to add.
- **PR moment**: log a new PR and a gym-rat mascot squats, pulls or presses it (matching the lift), the PR bell
  rings, the screen shakes, "NEW PR" slams in, mini plates fly as confetti, then the rat turns and hits a
  double-biceps flex (+1000 aura). About 5 seconds; tap or Escape to skip, Undo stays on top. Sound follows the
  iPhone silent switch and has its own on/off; reduced-motion settings get a still version. The story image
  carries the flexing rat too.
- **Progress chart**: each lift's PR over time, every entry, and your goal line. Hover or use the arrow keys for details.
- **History**: every entry with the change since the last one and PRs marked. Everything can be undone.
- **Share story**: a 1080×1920 image of your PR for Instagram, through your phone's share menu.
- **Copy sticker**: copies just the barbell and your number. Open an Instagram story over your own photo and paste.

## On your phone

- **iPhone**: open the link in Safari, tap Share, then Add to Home Screen. It opens full screen and works offline.
- **Android**: Chrome offers Install app from its menu.

## Your data

Signed out, entries stay in your browser on that device. Use **Export backup** before switching phones.

Signed in (Google or email), entries sync through Firebase to every phone you sign in on. They are cached
on the phone, so logging works offline and catches up when you have signal. The first sign-in on a phone
moves anything logged there while signed out into your account. Each account can only read its own data
(see `firestore.rules`).

## Development

No build step: `index.html` (the app, plus a 2D drawing used when WebGL is unavailable), `scene3d.js` (the 3D
scene; three.js 0.160.0 loads from jsdelivr through the import map), `sw.js` (offline cache),
`manifest.webmanifest`, the icons and `firestore.rules`. Serve the folder with any static server, for example `python3 -m http.server`.
After changing `index.html`, bump the cache name in `sw.js` so installed copies pick up the new version.

### Firebase setup (once)

1. Create a project at https://console.firebase.google.com (Google Analytics not needed).
2. Authentication → Sign-in method: enable **Google** and **Email/Password**.
3. Authentication → Settings → Authorized domains: add `inemyrovsk.github.io`.
4. Firestore Database → Create database (production mode) → Rules: paste `firestore.rules` → Publish.
5. Project settings → Your apps → Web app: copy `apiKey`, `authDomain`, `projectId` and `appId` into
   `FB` near the top of the script in `index.html`. These values are public by design; the rules protect the data.
