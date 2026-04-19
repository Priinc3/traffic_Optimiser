# traffic_Optimiser 🚦

A Smart Traffic Management System that uses AI to optimize signal timings based on real-time vehicle density.

## 🌟 Features
- **Real-time AI Detection**: Powered by YOLOv11 to count Cars, Bikes, and Rickshaws.
- **Dynamic Signal Timing**: Algorithmically calculates green-light duration based on actual lane load.
- **Distributed Camera Network**: Any smartphone can become a traffic camera by visiting a pairing link.
- **Premium Dashboard**: Real-time visualization of 4 lanes with state-of-the-art UI.

## 🛠️ Tech Stack
- **Backend**: Python, FastAPI, Socket.io, Ultralytics (YOLO)
- **Frontend**: React, Vite, Tailwind CSS v4, Lucide Icons
- **AI**: YOLOv11 (Custom Trained)

## 🚀 Getting Started

### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Mac/Linux
pip install fastapi uvicorn python-socketio ultralytics opencv-python-headless
python app.py
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 3. Pairing a Camera
1. Open the Dashboard (`localhost:5173`).
2. Copy the **Direct Link** from a vacant slot.
3. Open that link on a mobile device or a separate tab.
4. Upload a traffic photo (Simulation) or use the Live Camera.
5. Watch the AI process the feed in real-time!

## 📜 License
MIT
