from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import shutil
import os
import numpy as np
import requests
import time
import datetime
import io
import functools

# Lazy imports for faster startup
_tf_model = None
_tf_image = None
_genai = None

def get_tf_model():
    global _tf_model
    if _tf_model is None:
        from tensorflow.keras.models import load_model
        MODEL_PATH = os.path.join(os.path.dirname(__file__), 'plant_nutrient_model_mobilenetv2.h5')
        _tf_model = load_model(MODEL_PATH)
    return _tf_model

def get_tf_image():
    global _tf_image
    if _tf_image is None:
        from tensorflow.keras.preprocessing import image
        _tf_image = image
    return _tf_image

def get_genai():
    global _genai
    if _genai is None:
        import google.generativeai as genai
        GEMINI_API_KEY = "AIzaSyDU9oXYYTrlvvc1lDDZmN7xRQqZ9b9EK4E"
        genai.configure(api_key=GEMINI_API_KEY)
        _genai = genai
    return _genai


def _load_dotenv_simple(path):
    """Load key=value lines from a .env file into os.environ if not already set.
    Simple implementation to avoid extra dependencies.
    """
    try:
        if not os.path.exists(path):
            return
        with io.open(path, 'r', encoding='utf-8') as f:
            for raw in f:
                line = raw.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' not in line:
                    continue
                k, v = line.split('=', 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k and (k not in os.environ):
                    os.environ[k] = v
    except Exception:
        pass


# Try to load a .env file located next to this main.py (backend/.env)
DOTENV_PATH = os.path.join(os.path.dirname(__file__), '.env')
_load_dotenv_simple(DOTENV_PATH)

app = FastAPI()

# Allow CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Class indices for model predictions
CLASS_INDICES = {0: 'Nitrogen(N)', 1: 'Phosphorus(P)', 2: 'Potassium(K)'}

ADVICE_FALLBACK = {
    "Nitrogen(N)": (
        "## Nitrogen Deficiency — Quick Actions\n"
        "- Apply a nitrogen-rich fertilizer (e.g., Urea 46% N) as top dressing.\n"
        "- Split doses: 50% now, 50% after 10–14 days.\n"
        "- Maintain adequate soil moisture to improve uptake.\n"
        "- Monitor new leaves for greener color within 7–10 days.\n"
    ),
    "Phosphorus(P)": (
        "## Phosphorus Deficiency — Quick Actions\n"
        "- Apply DAP (18-46-0) or SSP as a soil application.\n"
        "- Avoid waterlogging; ensure good root aeration.\n"
        "- Add organic matter/compost to improve availability.\n"
        "- Expect improvement in new growth rather than old leaves.\n"
    ),
    "Potassium(K)": (
        "## Potassium Deficiency — Quick Actions\n"
        "- Apply MOP (Muriate of Potash, 60% K2O) as top dressing.\n"
        "- Split application if deficiency is severe.\n"
        "- Keep moderate, consistent irrigation; avoid salt stress.\n"
        "- Watch for reduced leaf edge yellowing after 7–10 days.\n"
    ),
}

def predict_image(img_path):
    tf_image = get_tf_image()
    model = get_tf_model()
    img = tf_image.load_img(img_path, target_size=(224, 224))
    x = tf_image.img_to_array(img)
    x = np.expand_dims(x, axis=0)
    x = x / 255.0
    preds = model.predict(x, verbose=0)  # verbose=0 for faster prediction
    class_idx = np.argmax(preds, axis=1)[0]
    confidence = float(np.max(preds))
    return CLASS_INDICES.get(class_idx, 'Unknown'), confidence

@app.get("/health")
async def health():
    return {"status": "ok"}


def _call_openweather_onecall(lat, lon, api_key, units='metric'):
    # Keep as fallback (may require paid plan)
    url = 'https://api.openweathermap.org/data/2.5/onecall'
    params = {
        'lat': lat,
        'lon': lon,
        'exclude': 'minutely',
        'units': units,
        'appid': api_key,
    }
    resp = requests.get(url, params=params, timeout=10)
    resp.raise_for_status()
    return resp.json()


def _call_openweather_timemachine(lat, lon, dt, api_key, units='metric'):
    url = 'https://api.openweathermap.org/data/2.5/onecall/timemachine'
    params = {
        'lat': lat,
        'lon': lon,
        'dt': int(dt),
        'units': units,
        'appid': api_key,
    }
    try:
        resp = requests.get(url, params=params, timeout=10)
        resp.raise_for_status()
        return resp.json()
    except requests.HTTPError as e:
        # Timemachine may be unavailable for some accounts or return errors; return an empty structure
        try:
            err_text = e.response.text if e.response is not None else str(e)
        except Exception:
            err_text = str(e)
        print(f"OpenWeather timemachine error for dt={dt}: {err_text}")
        return { 'current': {'dt': int(dt)}, 'hourly': [] }


def _call_open_meteo_forecast(lat, lon):
    """Call Open-Meteo API (FREE, no API key required) for weather forecast.
    Returns current weather, hourly forecast, and daily forecast for 7 days.
    """
    url = 'https://api.open-meteo.com/v1/forecast'
    params = {
        'latitude': lat,
        'longitude': lon,
        'current_weather': 'true',
        'current': 'relative_humidity_2m',
        'hourly': 'temperature_2m,precipitation_probability,precipitation,relative_humidity_2m',
        'daily': 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
        'timezone': 'auto',
    }
    resp = requests.get(url, params=params, timeout=10)
    resp.raise_for_status()
    return resp.json()


def analyze_weather_and_recommend(weather_data):
    """Analyze Open-Meteo weather data and generate fertilizer recommendations.
    weather_data contains: current_weather, daily (7 days), hourly
    """
    try:
        # Extract daily forecast (next 3 days)
        daily = weather_data.get('daily', {})
        times = daily.get('time', [])
        temp_max = daily.get('temperature_2m_max', [])
        temp_min = daily.get('temperature_2m_min', [])
        precip_sum = daily.get('precipitation_sum', [])
        precip_prob = daily.get('precipitation_probability_max', [])
        
        forecast_days = []
        for i in range(min(3, len(times))):
            forecast_days.append({
                'date': times[i],
                'temp_min': temp_min[i] if i < len(temp_min) else 0.0,
                'temp_max': temp_max[i] if i < len(temp_max) else 0.0,
                'rain_probability': (precip_prob[i] / 100.0) if i < len(precip_prob) else 0.0,
                'precipitation_mm': precip_sum[i] if i < len(precip_sum) else 0.0,
            })
        
        # Current weather summary
        current = weather_data.get('current_weather', {})
        cur_temp = current.get('temperature', 0)
        cur_windspeed = current.get('windspeed', 0)
        
        # Get current humidity from 'current' field
        current_data = weather_data.get('current', {})
        cur_humidity = current_data.get('relative_humidity_2m', 0)
        
        # Historical: use yesterday's data from daily if available (index -1 or estimate)
        historical = []
        if len(times) > 3:
            # Assume first entry is today, so we don't have true historical in this free API
            # We'll show a note instead
            historical.append({'date': 'Yesterday', 'precipitation_mm': 'N/A (historical data not available in free plan)'})
        
        hist_summary = f"Current: {cur_temp}°C, Wind: {cur_windspeed} km/h, Humidity: {cur_humidity}%."
        
        # Recommendation rules
        recommendation = []
        high_rain = any(d['rain_probability'] >= 0.5 for d in forecast_days[:2])
        high_temp = any(d['temp_max'] >= 35.0 for d in forecast_days[:3])
        low_temp = any(d['temp_min'] <= 10.0 for d in forecast_days[:3])
        
        if high_rain:
            recommendation.append('High chance of rain in the next 48 hours — postpone top-dressing fertilizer to avoid wash-off.')
        else:
            recommendation.append('Low rainfall probability in next 48 hours — safe to apply top-dressing fertilizer if needed.')
        
        if high_temp:
            recommendation.append('High daytime temperatures expected — water immediately after applying fertilizer to reduce leaf burn and improve uptake.')
        if low_temp:
            recommendation.append('Low night temperatures expected — nutrient uptake may be slower; monitor plants before heavy applications.')
        
        return {
            'summary': hist_summary,
            'historical': historical,
            'forecast': forecast_days,
            'recommendation': recommendation,
        }
    except Exception as e:
        print(f"[analyze_weather_and_recommend] Error: {e}")
        print(f"[analyze_weather_and_recommend] weather_data: {weather_data}")
        raise



@app.post("/predict/")
async def predict(file: UploadFile = File(...)):
    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    label, confidence = predict_image(file_location)
    return {"prediction": label, "confidence": confidence}

@app.post("/cure-advice/")
async def cure_advice(data: dict):
    deficiency = data.get('deficiency', '')
    # Call Ollama (local or remote) for advice
    try:
        ollama_url = "http://localhost:11434/api/generate"  # Adjust if needed
        
        # Create detailed prompt for comprehensive recommendations
        prompt = f"""You are an agricultural expert specializing in rice cultivation. A farmer has detected {deficiency} deficiency in their rice plants.

Provide a comprehensive, detailed treatment guide with the following structure:

1. **Introduction**: Brief explanation of why {deficiency} is important for rice plants and what happens when there's a deficiency.

2. **Step 1: Monitor Nutrient Levels**
   - How to check soil nutrient levels (soil testing kits, laboratory analysis)
   - What the recommended levels should be for rice crops
   - How to identify if levels are too high or too low

3. **Step 2: Adjust Fertilizer Application**
   - Specific fertilizer recommendations (exact NPK ratios, product names if possible)
   - Application rates and timing
   - How to reduce or eliminate excess nutrients if needed
   - Consider organic amendments (compost, manure, etc.)

4. **Step 3: Implement Nutrient-Specific Management Practices**
   - Crop rotation strategies
   - Water management practices
   - Soil pH management
   - Timing considerations (growth stages)

5. **Step 4: Monitor and Adjust**
   - How long to wait before seeing results
   - Signs of improvement
   - When to retest soil
   - How to make adjustments if needed

6. **Additional Tips**
   - Preventive measures for the future
   - Best practices for rice farming
   - Common mistakes to avoid

Provide practical, actionable advice that Indian rice farmers can implement. Be specific with measurements, timings, and product recommendations where applicable."""

        payload = {"model": "llama3.2", "prompt": prompt, "stream": True}
        response = requests.post(ollama_url, json=payload, timeout=120)
        advice = ""
        if response.ok:
            import json
            for line in response.text.splitlines():
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    advice += obj.get('response', '')
                except Exception:
                    continue
            if not advice:
                advice = ADVICE_FALLBACK.get(deficiency, 'No advice received.')
        else:
            advice = ADVICE_FALLBACK.get(deficiency, 'Could not get advice from Ollama.')
    except Exception as e:
        advice = ADVICE_FALLBACK.get(deficiency, f'Error contacting Ollama: {e}')
    return {"advice": advice}


@app.post('/translate/')
async def translate(data: dict):
    """Translate text to Tamil or Hindi using Ollama.
    Expects JSON: { "text": <string>, "target_language": "tamil"|"hindi" }
    """
    text = data.get('text', '')
    target_lang = data.get('target_language', 'tamil').lower()
    
    if not text:
        return JSONResponse(status_code=400, content={'error': 'text is required'})
    
    lang_map = {
        'tamil': 'Tamil',
        'hindi': 'Hindi'
    }
    target_name = lang_map.get(target_lang, 'Tamil')
    
    try:
        ollama_url = "http://localhost:11434/api/generate"
        prompt = f"Translate the following text to {target_name}. Only provide the translation, nothing else:\n\n{text}"
        payload = {"model": "llama3.2", "prompt": prompt, "stream": True}
        response = requests.post(ollama_url, json=payload, timeout=60)
        translated = ""
        if response.ok:
            import json
            for line in response.text.splitlines():
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    translated += obj.get('response', '')
                except Exception:
                    continue
            if not translated:
                translated = f'Translation to {target_name} failed.'
        else:
            translated = f'Could not translate to {target_name}.'
    except Exception as e:
        translated = f'Error: {e}'
    
    return {"translated_text": translated, "target_language": target_lang}


@app.post('/weather/')
async def weather(data: dict):
    """Expect JSON: { "lat": <float>, "lon": <float> }
    Returns structured weather forecast and fertilizer recommendations using Open-Meteo (FREE, no API key needed).
    """
    lat = data.get('lat')
    lon = data.get('lon')

    print(f"[/weather] received body keys: lat={'lat' in data}, lon={'lon' in data}")

    if lat is None or lon is None:
        return JSONResponse(status_code=400, content={
            'error': 'lat and lon are required',
            'received': {'lat': data.get('lat'), 'lon': data.get('lon')}
        })

    # Validate numeric
    try:
        lat = float(lat)
        lon = float(lon)
    except Exception:
        return JSONResponse(status_code=400, content={'error': 'lat and lon must be numeric values'})

    try:
        print(f"[/weather] attempting to use lat={lat} lon={lon} (Open-Meteo, no API key)")
        # Fetch weather from Open-Meteo (no API key required!)
        weather_data = _call_open_meteo_forecast(lat, lon)
        print("[/weather] Open-Meteo forecast fetched")

        analysis = analyze_weather_and_recommend(weather_data)
        return {
            'location': {'lat': lat, 'lon': lon},
            'analysis': analysis,
            'raw_forecast': weather_data,
        }
    except requests.HTTPError as e:
        # Include response body when available for easier debugging
        try:
            body = e.response.text if e.response is not None else str(e)
        except Exception:
            body = str(e)
        return JSONResponse(status_code=502, content={'error': f'Weather provider error', 'details': body} )
    except Exception as e:
        return JSONResponse(status_code=500, content={'error': f'Internal error: {e}'} )

@app.get("/fertilizer-shops/")
async def get_fertilizer_shops():
    """Get all fertilizer shops in Salem"""
    try:
        shops_file = os.path.join(os.path.dirname(__file__), 'fertilizer_shops.json')
        import json
        with open(shops_file, 'r', encoding='utf-8') as f:
            shops = json.load(f)
        return {"shops": shops}
    except Exception as e:
        return JSONResponse({"error": "Error loading shop data", "details": str(e)}, status_code=500)

@app.post("/fertilizer-shops/nearby/")
async def get_nearby_shops(data: dict):
    """Get fertilizer shops, optionally filtered by area or sorted randomly to show variety"""
    try:
        shops_file = os.path.join(os.path.dirname(__file__), 'fertilizer_shops.json')
        import json
        import random
        
        with open(shops_file, 'r', encoding='utf-8') as f:
            shops = json.load(f)
        
        # Get search query if provided
        area = data.get('area', '').lower()
        limit = data.get('limit', 5)
        
        if area:
            # Filter by area
            filtered_shops = [s for s in shops if area in s.get('area', '').lower() or area in s.get('address', '').lower()]
            if filtered_shops:
                result_shops = filtered_shops[:limit]
            else:
                # If no matches, return random shops
                result_shops = random.sample(shops, min(limit, len(shops)))
        else:
            # Return random shops to show variety
            result_shops = random.sample(shops, min(limit, len(shops)))
        
        return {"shops": result_shops, "total": len(shops)}
    except Exception as e:
        return JSONResponse({"error": "Error loading shop data", "details": str(e)}, status_code=500)

@app.post("/chat/")
async def chat(data: dict):
    message = data.get('message', '')
    
    if not message:
        return JSONResponse({"error": "No message provided"}, status_code=400)
    
    try:
        # Create system prompt to keep responses farming-focused
        system_prompt = """You are an expert agricultural assistant specializing in farming, crop management, and plant health. 
Your knowledge covers:
- Crop diseases and nutrient deficiencies
- Fertilizer recommendations and soil management
- Pest control and organic farming methods
- Irrigation and water management
- Seasonal crop planning
- Weather impacts on farming
- Best farming practices

Only answer questions related to farming and agriculture. If asked about non-farming topics, politely redirect the conversation back to agriculture.
Provide practical, actionable advice that farmers can implement."""
        
        # Combine system prompt with user message
        full_prompt = f"{system_prompt}\n\nFarmer's question: {message}\n\nYour response:"
        
        # Use Gemini API with the latest available model
        genai = get_genai()
        model = genai.GenerativeModel('models/gemini-2.5-flash')
        response = model.generate_content(full_prompt)
        
        # Check if response has text
        if hasattr(response, 'text') and response.text:
            return {"response": response.text}
        else:
            return {"response": "I apologize, but I couldn't generate a response. Please try rephrasing your question."}
    except Exception as e:
        return JSONResponse({"error": "Error getting response from AI", "details": str(e)}, status_code=500)
