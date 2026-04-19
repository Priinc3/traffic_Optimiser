import cv2
import threading
import time
import os
import random
import string
import base64
import numpy as np
from ultralytics import YOLO

class TrafficManager:
    def __init__(self, model_path='model/best.pt'):
        if not os.path.exists(model_path):
            model_path = "yolov8n.pt"
        self.model = YOLO(model_path)
        
        # Lanes: Internal (Files) + External (Live Sockets)
        self.lanes = {} # ID: {name, type: 'file'|'socket', density: {}, last_frame: b64_bytes}
        self.pairing_codes = {} # Code: sid (once paired)
        self.pending_codes = set() # Codes waiting for pairing
        
        self.isRunning = False
        self.settings = {
            "base_green_time": 20,
            "max_green_time": 120,
            "weight_car": 1.5,
            "weight_bike": 0.5,
            "weight_rickshaw": 1.2
        }
        
        self.signal_status = {
            "active_lane": None,
            "time_remaining_sec": 0
        }

    def generate_new_pairing_code(self):
        """Generates a 6-digit numeric code for the dashboard."""
        code = ''.join(random.choices(string.digits, k=6))
        self.pending_codes.add(code)
        return code

    def validate_code(self, code, sid):
        if code in self.pending_codes:
            self.pending_codes.remove(code)
            self.lanes[sid] = {
                "name": f"Mobile Feed {code}",
                "type": "socket",
                "density": {"total": 0, "active_cars": 0, "active_bikes": 0, "active_rickshaws": 0},
                "last_frame": None,
                "annotated_frame": None,
                "is_processing": False
            }
            return True
        return False

    def remove_stream(self, sid):
        if sid in self.lanes:
            del self.lanes[sid]

    def update_external_frame(self, sid, b64_data):
        """Processes a frame received from a mobile device."""
        if sid not in self.lanes: return
        
        # Frame dropping if busy
        if self.lanes[sid].get("is_processing"): return
        
        try:
            self.lanes[sid]["is_processing"] = True
            # Decode image
            img_data = base64.b64decode(b64_data)
            nparr = np.frombuffer(img_data, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if frame is None: return
            
            # Size for stability
            frame = cv2.resize(frame, (640, 360)) 
            
            # Inference
            results = self.model(frame, verbose=False, max_det=30, conf=0.25)
            annotated = results[0].plot()
            
            # Map name indices to names
            names = self.model.names
            
            # Update Stats
            cars, bikes, others = 0, 0, 0
            for box in results[0].boxes:
                cls_id = int(box.cls[0])
                name = names[cls_id].lower()
                
                if 'car' in name: cars += 1
                elif 'bike' in name or 'motor' in name: bikes += 1
                elif 'truck' in name or 'auto' in name or 'bus' in name or 'rickshaw' in name: others += 1
                else: others += 1
                
            self.lanes[sid]["density"] = {
                "active_cars": cars,
                "active_bikes": bikes,
                "active_rickshaws": others,
                "total": cars + bikes + others
            }
            
            # Encode back to Jpeg
            _, buffer = cv2.imencode('.jpg', annotated)
            self.lanes[sid]["last_frame"] = base64.b64encode(buffer).decode('utf-8')
            
        except Exception as e:
            print(f"Error processing socket frame: {e}")
        finally:
            if sid in self.lanes:
                self.lanes[sid]["is_processing"] = False

    def signal_logic_loop(self):
        """The brain of the traffic light."""
        while self.isRunning:
            time.sleep(1)
            if not self.lanes: 
                self.signal_status["active_lane"] = None
                continue

            if self.signal_status["time_remaining_sec"] > 0:
                self.signal_status["time_remaining_sec"] -= 1
            else:
                # Cycle to next available lane
                lane_ids = list(self.lanes.keys())
                current = self.signal_status["active_lane"]
                
                if current not in lane_ids:
                    next_id = lane_ids[0]
                else:
                    idx = (lane_ids.index(current) + 1) % len(lane_ids)
                    next_id = lane_ids[idx]
                
                density = self.lanes[next_id]["density"]
                calc_time = (
                    self.settings["base_green_time"] + 
                    (density["active_cars"] * self.settings["weight_car"]) +
                    (density["active_bikes"] * self.settings["weight_bike"])
                )
                
                self.signal_status["active_lane"] = next_id
                self.signal_status["time_remaining_sec"] = min(int(calc_time), self.settings["max_green_time"])

    def start_streams(self):
        self.isRunning = True
        t = threading.Thread(target=self.signal_logic_loop, daemon=True)
        t.start()

    def get_current_stats(self):
        """Returns enough data for the dashboard to render everything."""
        return {
            "signal": self.signal_status,
            "lanes": {sid: {"name": l["name"], "density": l["density"], "frame": l["last_frame"]} for sid, l in self.lanes.items()},
            "settings": self.settings
        }

    def update_settings(self, new_settings):
        for k, v in new_settings.items():
            if k in self.settings:
                self.settings[k] = float(v)
