from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import socketio
import uvicorn
from traffic_logic import TrafficManager
import base64
import numpy as np
import cv2

# Create Socket.io server
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
app = FastAPI(title="Smart Traffic Dashboard")

# Combine FastAPI and Socket.io
socket_app = socketio.ASGIApp(sio, app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

manager = TrafficManager()

@sio.event
async def connect(sid, environ):
    print(f"Device connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"Device disconnected: {sid}")
    manager.remove_stream(sid)

@sio.event
async def join_stream(sid, data):
    # data expects {'code': '123456'}
    code = data.get('code')
    if manager.validate_code(code, sid):
        print(f"Stream paired: {sid} to code {code}")
        await sio.emit('pairing_success', {'status': 'success'}, room=sid)
    else:
        await sio.emit('pairing_error', {'message': 'Invalid code'}, room=sid)

import asyncio

@sio.on('stream_frame')
async def handle_stream(sid, data):
    """Broadcaster sends a base64 frame."""
    try:
        if "," in data:
            _, encoded = data.split(",", 1)
        else:
            encoded = data
        
        # Offload heavy AI processing to a background thread
        if sid in manager.lanes:
            asyncio.create_task(asyncio.to_thread(manager.update_external_frame, sid, encoded))
        else:
            print(f"⚠️ Unrecognized frame from {sid}. Needs pairing.")
    except Exception as e:
        pass

@app.get("/api/stats")
async def get_stats():
    return manager.get_current_stats()

@app.post("/api/settings")
async def update_settings(settings: dict):
    manager.update_settings(settings)
    return {"status": "success"}

@app.get("/api/get_code")
async def get_pairing_code():
    """Dashboard calls this to get a new code for a user to enter."""
    code = manager.generate_new_pairing_code()
    return {"code": code}

if __name__ == "__main__":
    manager.start_streams() # Start internal loops if any
    uvicorn.run(socket_app, host="0.0.0.0", port=8000)
