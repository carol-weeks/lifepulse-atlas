# LifePulse Atlas

**LifePulse Atlas** is a blind-accessible, keyboard-driven real-life simulation app built natively for **NixOS + GTK3 + ATK/Orca**.

## Quick Launch on NixOS
1. Extract `lifepulse-atlas-nixos.zip`
2. Open a terminal inside the `lifepulse-atlas-nixos` folder and run:
```bash
./run.sh
```
Or launch directly with Nix Flakes:
```bash
nix --extra-experimental-features "nix-command flakes" run .
```

## Key Features
- **Start at Any Life Stage:** Begin as a **Child (Age 10)**, **Teen (Age 16)**, or **Adult (Age 21)**.
- **Live Anywhere in the World:** Choose preset cities or enter any city/country globally, complete with local wireless carriers (**T-Mobile, Verizon, AT&T**, etc.), banks, malls, car dealerships, schools/colleges, and local employers.
- **Job Manager & DMV:** Select your career path, pass the **DMV Written Permit Test** and **Road Test**, and buy vehicles from local dealerships.
- **Marriage, Shared Household & Co-Parenting:** Get married, move into the same home together, combine finances into a **Joint Household Account**, choose a **9-Day** or **9-Month** pregnancy, and raise children together.
- **Nightly End-of-Day Questionnaire:** Wrap up every day by logging your mood, sending a goodnight text, setting tomorrow's focus, and reviewing household earnings/spending.
- **Orca & Keyboard Accessibility:** Full GTK3/ATK accessibility labels, `Alt+1` through `Alt+7` tab shortcuts, and `libcanberra` audio feedback cues.

## Phone apps (Android and iPhone)

The `mobile/` folder has LifePulse Atlas for phones: the same life, rebuilt in HTML and JavaScript (`mobile/www/state.js` follows the same rules as `core/state.py`).

- **Works with TalkBack (Android) and VoiceOver (iPhone):** every result is announced, every control is a labeled button or form field, decorative emoji are hidden from screen readers, and focus moves into and out of pop-ups. There is also an optional built-in voice, large text and high contrast.
- **Daily streak:** open the app each day to grow your streak and get a cash bonus (up to $70 a day).
- **Quote of the day:** a new life quote every day (`data/daily_quotes.json`).
- **Daily sound effects:** a different sound of the day for each day of the week (Birdsong, Ocean Waves, Heartbeat Pulse and more), plus sounds for paychecks, texts, graduating, passing the DMV tests, bedtime and the morning alarm. You can turn them off in Settings.
- `mobile/android`: build with `cd mobile/android && nix-shell sdk.nix --run ./build.sh` to get `build/LifePulseAtlas.apk`. Keep `release.keystore` and its password file safe, because updates must be signed with the same key. They are not in git.
- `mobile/ios`: the iPhone and iPad app (Swift). It needs a Mac to build, so GitHub's macOS builders make it (`.github/workflows/mobile.yml`). Sign the `.ipa` with your Apple ID using AltStore or Sideloadly. Or, on a Mac: `brew install xcodegen && cd mobile/ios && xcodegen generate`, open the project in Xcode, choose your team and press Run.
- `mobile/tools/export_data.py` copies the `data/` folder into `mobile/www/data.js`.
- Ready-made APK and iPhone builds are on the GitHub **Releases** page.

## License

LifePulse Atlas is free software under the **GNU Affero General Public License v3.0** (AGPL-3.0). See [LICENSE](LICENSE).

## Voices

The desktop app can speak with any English voice in Speech Dispatcher (such as OpenEVV and RHVoice) or
with classic eSpeak. Choose one in the "Voice for all my apps" list. Your choice works in all the apps.
