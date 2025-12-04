from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from ai_service import predict_disaster
from weather_service import get_weather_data
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class EmergencyRequest(BaseModel):
    user_id: str
    lat: float
    lng: float

# EMAIL CONFIGURATION
# REPLACE THESE WITH YOUR REAL CREDENTIALS
SENDER_EMAIL = "sandeepsandeep36825@gmail.com"
SENDER_PASSWORD = "Welcome@123"
RECIPIENT_EMAIL = "u19g021s0174@gmail.com"

def send_sos_email(user_id, lat, lng):
    try:
        if "YOUR_EMAIL" in SENDER_EMAIL:
            print("Email not sent: SENDER_EMAIL not configured.")
            return

        msg = MIMEMultipart()
        msg['From'] = SENDER_EMAIL
        msg['To'] = RECIPIENT_EMAIL
        msg['Subject'] = f"SOS ALERT: User {user_id} Needs Help!"

        body = f"""
        EMERGENCY ALERT
        
        User ID: {user_id}
        Location: {lat}, {lng}
        Google Maps Link: https://www.google.com/maps/search/?api=1&query={lat},{lng}
        
        Please send help immediately.
        """
        msg.attach(MIMEText(body, 'plain'))

        # Connect to Gmail SMTP server
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(SENDER_EMAIL, SENDER_PASSWORD)
        text = msg.as_string()
        server.sendmail(SENDER_EMAIL, RECIPIENT_EMAIL, text)
        server.quit()
        print(f"SOS Email sent to {RECIPIENT_EMAIL}")
    except Exception as e:
        print(f"Failed to send email: {e}")

@app.get("/")
def read_root():
    return {"message": "Disaster Management System API"}

@app.post("/api/detect")
async def detect_disaster(file: UploadFile = File(...)):
    contents = await file.read()
    result = predict_disaster(contents)
    return result

@app.post("/api/emergency")
def report_emergency(req: EmergencyRequest):
    print(f"EMERGENCY REPORTED: User {req.user_id} at {req.lat}, {req.lng}")
    
    # Send Email Notification
    send_sos_email(req.user_id, req.lat, req.lng)
    
    return {"status": "received", "message": "Help is on the way!"}

@app.get("/api/weather")
def get_weather(lat: float = 40.7128, lng: float = -74.0060):
    return get_weather_data(lat, lng)

@app.get("/api/alerts")
def get_alerts(lat: float = 40.7128, lng: float = -74.0060):
    # Fetch generic alerts (Mocking location-based logic)
    # In a real app, you'd query a DB for alerts within radius of (lat, lng)
    alerts = [
        {"id": 1, "type": "Fire", "severity": "High", "location": "Nearby Sector", "message": f"Wildfire reported near {lat}, {lng}. Evacuate immediately."},
        {"id": 2, "type": "Flood", "severity": "Medium", "location": "Local River", "message": "Water levels rising in your area."}
    ]
    
    # Fetch live weather alerts for specific location
    weather = get_weather_data(lat, lng)
    if "alerts" in weather and weather["alerts"]:
        for i, alert_msg in enumerate(weather["alerts"]):
            alerts.append({
                "id": 100 + i,
                "type": "Weather",
                "severity": weather["risk_level"],
                "location": weather["location"],
                "message": alert_msg
            })
            
    return alerts

import random

@app.get("/api/shelters")
def get_shelters(lat: float = 40.7128, lng: float = -74.0060):
    # Generate mock shelters around the provided location
    shelters = []
    base_names = ["City Hall Shelter", "Community Center", "High School Safe Zone", "Veterans Hall", "Salvation Army"]
    types = ["General", "Medical", "Food/Water", "Women & Children"]
    
    for i in range(5):
        # Random offset within ~5km
        lat_offset = random.uniform(-0.05, 0.05)
        lng_offset = random.uniform(-0.05, 0.05)
        
        capacity = random.randint(50, 500)
        occupancy = random.randint(0, capacity)
        is_full = occupancy >= capacity
        
        shelters.append({
            "id": i + 1,
            "name": f"{base_names[i % len(base_names)]} {i+1}",
            "lat": lat + lat_offset,
            "lng": lng + lng_offset,
            "capacity": capacity,
            "occupancy": occupancy,
            "vacancy": capacity - occupancy,
            "status": "Full" if is_full else "Open",
            "type": random.choice(types)
        })
        
    return shelters
