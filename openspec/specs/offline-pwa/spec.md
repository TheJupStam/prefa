# Offline Support (PWA) Specification

## Purpose
Defines installation and offline behaviour and the update flow. Implemented in `vite.config.ts` and `src/pwa.tsx`.

## Requirements

### Requirement: Installable app
The game SHALL ship a web manifest (name "Πρέφα", standalone display, icons at 192 and 512 px including a maskable icon, Apple touch icon) so it can be installed on a phone or desktop.

#### Scenario: Install
- **WHEN** a supported browser loads the site
- **THEN** it offers to install the app as "Πρέφα"

### Requirement: Works offline
A service worker SHALL precache the app shell (JS, CSS, HTML, images, manifest) and all card artwork so that the whole game, including AI play, works with no network. Sound effects SHALL be synthesized so they need no files.

#### Scenario: Offline play
- **WHEN** the device is offline after a first visit
- **THEN** the game loads and can be played

### Requirement: Prompted updates
New versions SHALL download in the background and SHALL NOT reload the page automatically. A banner SHALL tell the player an update is ready and apply it only when the player taps Update, so a hand is never interrupted.

#### Scenario: Update ready
- **WHEN** a new version has been downloaded
- **THEN** a banner "A new version is available" with an Update button appears and the current hand continues until the button is pressed

### Requirement: Update checks
While the app is running it SHALL check for updates when returning to the foreground, when the network comes back, and every three hours, only while online.

#### Scenario: Returning to the app
- **WHEN** an installed app that stayed open for days becomes visible again
- **THEN** it checks for a new version

### Requirement: Old caches removed
Outdated precache entries SHALL be cleaned up when a new version activates.

#### Scenario: After update
- **WHEN** a new version activates
- **THEN** caches from the previous version are removed
