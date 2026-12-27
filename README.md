# Frontroom Survival

A Firebot plugin by bLazem for Twitch streams. Chat plays **Zombie Apocalypse → Alien Invasion → Nuclear Fallout** with one command and a shared leaderboard. Disable any game to skip it in the rotation.

**[Download FrontroomSurvival.js](https://raw.githubusercontent.com/blazem/frontroom-survival/main/FrontroomSurvival.js)** · [Download the whole project](https://github.com/blazem/frontroom-survival/archive/refs/heads/main.zip)

## Install

1. Save the JavaScript file above. If your browser displays the code, use Save As and keep the `.js` extension. The plugin runs directly in Firebot. No build step is required.
2. In Firebot v5, disable any existing game that listens for `!fight`. Open **Settings → Plugins**, install the file and enable Frontroom Survival. The original setup used Firebot 5.67.0 on Windows.
3. Open **Configure** and set **Twitch bot login** to the username of your connected Firebot bot account. Leave out passwords and tokens. An empty login prevents rounds from starting.
4. Choose **Game title overlay**, adjust your settings and save. For chat-only play, turn off **Show game titles**.
5. Under **Time-Based**, add a timer with a **Chat** effect. Set the sender to **Bot** and the message to `!outbreak`. Suggested settings are 20 minutes (1,200 seconds), only when live, and zero required chat lines. Keep the interval longer than the entry window.

To start immediately, send `!outbreak` from the configured bot in Twitch chat. This posts publicly even when the stream is offline. The plugin listens for the actual chat message, so a simulated event will not start a game.

## Commands

| Command | Who | Action |
| --- | --- | --- |
| `!outbreak` | Configured bot | Start the next enabled game |
| `!fight` | Viewer | Enter once per round and receive random gear |
| `!zscore` | Viewer | Show your session points |
| `!ztop` | Viewer | Show the five highest scores |

## Scoring and timing

Players have two minutes to join by default. Each player rolls independently for survival (50% by default) and scores 0–8 kills. Gear is cosmetic. The default score is **5 for entering + 2 per kill + 25 if you survive**. Surviving with two kills earns 34 points.

Configure each game's survival percentage separately. Entry points, kill points, the survival bonus, maximum kills and entry time are shared. Changes to scoring apply from the next round. Turn off automatic leaderboard announcements to keep results shorter. If you disable every game, also pause the Firebot timer to suppress its chat message.

Scores live in memory. A new Twitch stream resets the session, with a ten-minute grace period after an observed disconnect. Reloading the plugin or restarting Firebot clears scores.

## OBS titles

In **Settings → Plugins → Frontroom Survival → Configure**, choose **Default overlay** or a named Firebot overlay. If a newly created instance is missing, choose **Other named overlay** and enter its exact name. An unknown name skips the title and logs a warning. Make sure the matching Firebot overlay is visible as a browser source in your OBS scene. To show text behind your camera, place the browser source below the keyed camera and above the background.

Edit each title separately. Use `ALIEN|INVASION` for two lines. Colour, size and vertical position apply to all games. The default is purple, 86 px at 1280 wide, centred at 50%. Titles use Serpentine when installed and a sans-serif fallback otherwise. The font is not bundled.

## Optional ticker export

Leave **Optional ticker export folder** blank for normal chat and titles. To feed your own ticker, specify an existing writable absolute folder dedicated to this export. The plugin replaces `survival.json` there with a timestamp, an offline flag and up to five names and scores. Keep this file out of source control. The export is a display snapshot, not a save file. A custom ticker renderer is separate.

## Offline tests

Run `node test.cjs` from the extracted project with Node.js 24. The tests mock Firebot, chat, timers and file writes. They cover all eight game selections, bot permissions, scoring, chance limits, mid-round changes and overlay routing.

Version 1.2.1 adapts the original 1.2.0 stream setup for other channels. The bot login, overlay choice and ticker folder are configurable. No personal Firebot profile or viewer data is included.
