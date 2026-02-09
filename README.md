<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# FairPlay Coach - Football Subs Manager

FairPlay Coach is a tool designed to help football coaches manage player rotations fairly and efficiently. It ensures equal playing time, suggests substitutions, and tracks match events.

## Features

-   **Fair Rotation System**: Automatically calculates optimal rotation times based on team size and match duration.
-   **Smart Alerts**: Notifications at **15s, 10s, and 5s** before rotation to ensure timely changes.
-   **Background Timer**: Robust match timer that continues accurately even when the app is minimized or the screen is off.
-   **Match History**: Tracks goals, substitutions, and playing time for post-match analysis.
-   **Team Management**: Easy roster management with "Absent" toggle for players not available on match day.
-   **Full Localization**: Complete French translation for a seamless experience.

## Run Locally

**Prerequisites:** Node.js

1.  Install dependencies:
    `npm install`
2.  Run the app:
    `npm run dev`

## Recent Updates

-   **Enhanced Timer**: Switched to a timestamp-delta system to prevent timer drift when the app is in the background.
-   **Improved Alerts**: Added specific countdown alerts (10s, 5s) for better rotation awareness.
-   **Localization**: Fixed hardcoded strings to ensure full French language support.
