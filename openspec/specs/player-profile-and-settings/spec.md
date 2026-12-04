# Player Profile, Themes and Persistence Specification

## Purpose
Defines player customisation, opponent naming, themes, and what the app remembers in the browser. Implemented in `src/ui/players.ts`, `src/ui/ProfileDialog.tsx`, `src/ui/theme.ts` and `src/App.tsx`. There is no backend; all state lives in `localStorage`.

## Requirements

### Requirement: Player profile
On first launch the game SHALL ask for the player's name and an avatar (chosen from a fixed set of emoji) before play, and SHALL let the player edit them later. Names SHALL be trimmed, whitespace-collapsed and limited to 16 characters.

#### Scenario: First launch
- **WHEN** no profile is stored
- **THEN** the profile dialog is shown and no AI move happens until it is saved

#### Scenario: Long name
- **WHEN** the player enters a name longer than 16 characters
- **THEN** it is truncated to 16 characters

### Requirement: Random opponents
Each new game SHALL give the two opponents different random Greek names (nicknames and kafeneio-style names such as "Κυρ Νίκος" or "Γιαγιά Κατίνα") with avatars suited to the name and different from each other. The player MAY re-roll opponents in the new-game dialog.

#### Scenario: Distinct opponents
- **WHEN** opponents are generated
- **THEN** their names are different and their avatars are different

### Requirement: Themes
The game SHALL offer two themes, "Kafeneio" (dark, default) and "Aegean" (light), selectable in Settings. The choice SHALL persist and SHALL update the browser theme colour.

#### Scenario: Switching theme
- **WHEN** the player selects Aegean
- **THEN** the UI switches to the light theme immediately and stays on it after reload

### Requirement: Settings panel
Settings SHALL expose language, AI level, theme, opponents' cards visibility, play-both-defenders, sound, vibration, new game, and the build version (short commit id and date).

#### Scenario: Version shown
- **WHEN** the player opens Settings
- **THEN** the installed version string is displayed

### Requirement: Autosave and resume
The game state, per-seat status labels, score sheet history and opponents SHALL be saved after every change, and the game SHALL resume exactly where it was on reload. Settings, profile, language, theme and AI level SHALL be stored separately and survive "new game".

#### Scenario: Reload mid-hand
- **WHEN** the page is reloaded during a hand
- **THEN** the same hand, scores and score sheet are restored

### Requirement: Analytics
The deployed site SHALL include Vercel Web Analytics.

#### Scenario: Analytics component
- **WHEN** the app mounts in production
- **THEN** the Vercel Analytics script is active
