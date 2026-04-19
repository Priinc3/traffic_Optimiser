# AI Context — traffic_Optimiser

## Overview
- **Purpose**: A full-stack smart traffic management system utilizing YOLOv11 for real-time vehicle density monitoring and dynamic signal optimization.
- **Stack**: Backend: FastAPI + Socket.io + YOLOv11; Frontend: React + Vite + Tailwind CSS (v4).
- **Status**: Production-Ready / Optimization Phase
- **Version**: 1.0.0
- **Last Updated**: 2026-04-19

## File Structure
```text
traffic_Optimiser/
├── backend/
│   ├── app.py              # FastAPI server + WebSocket gateway
│   ├── traffic_logic.py    # YOLO inference & dynamic timing logic
│   └── model/
│       └── best.pt         # Custom trained YOLOv11 weights
├── frontend/
│   ├── src/                # React components & UI logic
│   ├── public/             # Static assets
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
└── README.md
```

## Key Components
| Component | File | Purpose |
|-----------|------|---------|
| TrafficManager | `backend/traffic_logic.py` | Handles model inference, lane state, and timing algorithm. |
| Socket Gateway | `backend/app.py` | Real-time bi-directional frame transport. |
| Dashboard | `frontend/src/App.jsx` | 4-slot monitoring grid with density analytics. |
| Broadcaster | `frontend/src/components/Stream.jsx` | Mobile-optimized camera/simulation streamer. |

## Environment Variables
The system currently runs on `localhost`. For production deployment, update the socket URL in `Stream.jsx`.

## API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/stats` | Returns current signal state and lane density. |
| POST | `/api/settings` | Updates timing weights and buffer times. |
| GET | `/api/get_code` | Generates a 6-digit pairing code for new devices. |

## Next Steps
- [ ] Add historical data logging (PostgreSQL/SQLite).
- [ ] Enable multi-junction coordination (Mesh logic).
- [ ] Implement user authentication for control center.
