# Changelog

Format: [YYYY-MM-DD] | [vX.X.X] | [Type: Added/Fixed/Changed/Removed]

---

## [1.0.0] — 2026-04-19

### Added
- **Project Structure**: Created `traffic_Optimiser` repository with clean backend/frontend separation.
- **AI Core**: Integrated custom YOLOv11 model with threaded background inference.
- **Dynamic Timing**: Logic to adjust green light signals based on weighted vehicle counts (weighted for cars vs bikes).
- **Socket Streaming**: High-performance WebSocket bridge for mobile camera feeds (30fps capable).
- **Pairing System**: Zero-configuration pairing using 6-digit codes and one-click "Direct Links".
- **Glassmorphism UI**: High-fidelity dashboard built with Tailwind v4 and smooth Framer-like animations.

### Technical Notes
- Implemented frame-dropping logic in the backend to prevent CPU thermal throttling during multi-lane processing.
- Forced `websocket` transport in Socket.io to prevent SID-cycling bugs during polling-to-ws upgrades.
- Used React Refs for status timers to solve the "Closure Trap" bug during stream initialization.
