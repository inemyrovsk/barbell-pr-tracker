# Barbell PR tracker

Your personal records as a loaded barbell, like the mini PR barbells lifters keep on their desks.
Log a lift, the plates go on the bar, and a plate stand holds what you still need for your goal.
Post the result to your Instagram story in one tap.

**Open it:** https://inemyrovsk.github.io/barbell-pr-tracker/

<img src="screenshots/phone.png" width="300" alt="Bench press at 102.5 kg, loaded with 25, 15 and 1.25 kg plates per side"> <img src="screenshots/story.png" width="300" alt="Instagram story image: New PR, bench press 102.5 kg">

## What it does

- **Lifts**: bench press, squat, deadlift and overhead press, plus any lift you add.
- **Loaded bar**: your PR drawn with competition-colour plates per side, in kg (20 kg bar) or lb (45 lb bar).
- **Plate stand**: set a goal and the stand holds the plates you still have to add.
- **History**: every entry with the change since the last one and PRs marked. Everything can be undone.
- **Share story**: a 1080×1920 image of your PR for Instagram, through your phone's share menu.
- **Copy sticker**: copies just the barbell and your number. Open an Instagram story over your own photo and paste.

## On your phone

- **iPhone**: open the link in Safari, tap Share, then Add to Home Screen. It opens full screen and works offline.
- **Android**: Chrome offers Install app from its menu.

## Your data

Entries stay in your browser on that device. Nothing is sent anywhere.
Use **Export backup** before switching phones and **Import** on the new one.

## Development

One static page, no build step: `index.html`, `sw.js` (offline cache), `manifest.webmanifest` and the icons.
Serve the folder with any static server, for example `python3 -m http.server`.
After changing `index.html`, bump the cache name in `sw.js` so installed copies pick up the new version.
