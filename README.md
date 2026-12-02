# Whizbee Timer

A shared countdown timer with a controller and a fullscreen display.

## Features

| Feature | Description | Use |
| --- | --- | --- |
| Three preset durations | Choose between 15, 30, and 45-second countdown presets, configurable through environment variables. | Quickly prepare a timer for short activities, breaks, or quiz rounds. |
| Remote controller | Control the timer from a dedicated `/controller` page or from `/`. | Start, pause, reset, and select durations from the host device or another LAN device. |
| Fullscreen display | Show the remaining seconds and status messages on a separate `/timer` page. | Present the countdown clearly on a monitor, projector, or classroom screen. |
| Real-time synchronization | Socket.IO keeps the controller and display connected to the same server state. | Every connected screen updates together when the timer starts, stops, resets, or finishes. |
| Start, stop, and reset controls | Start a countdown, pause it, or return it to the selected duration. | Manage timer runs without restarting the app or refreshing the display. |
| Accurate countdown | The server tracks the finish time and clients calculate remaining seconds using the server clock. | The countdown remains accurate across connections and avoids timer drift. |
| Live status indicators | The controller shows connected, idle, running, paused, and finished states. | Operators can confirm the system connection and timer status at a glance. |
| Countdown sound effects | A tick plays once per visible second and a finish sound plays when time expires. | Helps participants track progress and clearly identify the end of a round. |
| LAN and browser support | Vite accepts LAN connections and the Socket.IO server allows configured browser origins. | Multiple devices can use the timer over the same local network. |

## Run locally

1. Copy `.env.example` to `.env` and adjust the values if needed.
2. Run `npm install` (`npm.cmd install` in Windows PowerShell if script execution is disabled).
3. Run `npm run dev` (`npm.cmd run dev` in Windows PowerShell). This starts Vite and the Socket.IO server together.
4. Open `http://localhost:5173/controller` for controls and `http://localhost:5173/timer` for the display.

The controller is also available at `/`. The Socket.IO server keeps the selected duration and timer state in memory, so refreshing either browser page does not restart the countdown. Restarting the server resets the timer.

## Open from another device on your LAN

Connect both devices to the same network. Run `npm.cmd run dev` on the Windows computer hosting the app and find its IPv4 address with `ipconfig`. On the other device, open `http://<YOUR_IPV4>:5173/timer`; use `http://<YOUR_IPV4>:5173/controller` for remote controls. To run only the socket server, use `npm.cmd run server`.

Vite listens on the network interface and the Socket.IO server listens on `TIMER_PORT`. With `VITE_SOCKET_URL` blank, each browser connects to `VITE_SOCKET_PORT` on the same host used to open the page. The server automatically accepts browser origins for this computer's IPv4 addresses on port 5173. If the page does not load, allow Node.js or ports 5173 and the configured socket port through the host computer's firewall for the private network.

## Configuration

- `VITE_SOCKET_URL`: optional Socket.IO server URL override. Leave it blank for local and LAN use.
- `VITE_SOCKET_PORT`: Socket.IO port used by the browser when `VITE_SOCKET_URL` is blank. Keep it equal to `TIMER_PORT`.
- `VITE_TIME_1`, `VITE_TIME_2`, `VITE_TIME_3`, `VITE_TIME_4`: the four durations, in seconds (defaults 15, 30, 45 and 120). The server and browser read these same values.
- `TIMER_PORT`: port for the Socket.IO server.
- `TIMER_CORS_ORIGIN`: additional browser origins allowed to connect. Separate multiple origins with commas.

The display preloads `public/sfx/tick-once.mp3` and plays it once per visible second from the first countdown change. It plays `public/sfx/timesup.mp3` when the timer finishes; **STOP SOUND** on the controller silences it on every display (starting or resetting the timer also stops it). Timers of a minute or longer (the 2-minute option) show `0:00` without the "TIME'S UP!" text. Browser autoplay settings can require interaction with the display page before audio is allowed.
