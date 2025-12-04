import requests

API_KEY = "51d6f5534939f53d0e6f949dd88e73fc"
BASE_URL = "https://api.openweathermap.org/data/2.5/weather"

def get_weather_data(lat: float, lng: float):
    try:
        url = f"{BASE_URL}?lat={lat}&lon={lng}&appid={API_KEY}&units=metric"
        response = requests.get(url)
        data = response.json()
        
        if response.status_code != 200:
            return {"error": data.get("message", "Failed to fetch weather data")}

        # Extract relevant data
        weather_main = data.get("weather", [{}])[0].get("main", "Unknown")
        description = data.get("weather", [{}])[0].get("description", "Unknown")
        temp = data.get("main", {}).get("temp", 0)
        humidity = data.get("main", {}).get("humidity", 0)
        wind_speed = data.get("wind", {}).get("speed", 0)
        
        # Rainfall (mm in last 1h or 3h)
        rain_1h = data.get("rain", {}).get("1h", 0)
        rain_3h = data.get("rain", {}).get("3h", 0)
        
        # Risk Analysis
        risk_level = "Low"
        alerts = []
        
        if rain_1h > 10 or rain_3h > 30:
            risk_level = "High"
            alerts.append("Heavy Rainfall Warning")
        elif rain_1h > 2:
            risk_level = "Medium"
        
        if wind_speed > 20: # m/s
            risk_level = "High"
            alerts.append("High Wind Warning")
            
        if "storm" in description.lower() or "thunder" in description.lower():
            risk_level = "High"
            alerts.append("Storm Warning")

        return {
            "location": data.get("name", "Unknown Location"),
            "temperature": temp,
            "condition": weather_main,
            "description": description,
            "humidity": humidity,
            "wind_speed": wind_speed,
            "rainfall_1h": rain_1h,
            "risk_level": risk_level,
            "alerts": alerts
        }

    except Exception as e:
        print(f"Error fetching weather: {e}")
        return {"error": str(e)}
