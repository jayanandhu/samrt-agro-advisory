from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import shutil
import os
import numpy as np
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image
import requests
import google.generativeai as genai

app = FastAPI()

# Configure Gemini API
GEMINI_API_KEY = "AIzaSyDU9oXYYTrlvvc1lDDZmN7xRQqZ9b9EK4E"
genai.configure(api_key=GEMINI_API_KEY)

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

# Load model and class indices
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../plant_nutrient_model_mobilenetv2.h5')
model = load_model(MODEL_PATH)
CLASS_INDICES = {0: 'Nitrogen(N)', 1: 'Phosphorus(P)', 2: 'Potassium(K)'}  # Update if more classes

def predict_image(img_path):
    img = image.load_img(img_path, target_size=(224, 224))
    x = image.img_to_array(img)
    x = np.expand_dims(x, axis=0)
    x = x / 255.0
    preds = model.predict(x)
    class_idx = np.argmax(preds, axis=1)[0]
    return CLASS_INDICES.get(class_idx, 'Unknown')

@app.post("/predict/")
async def predict(file: UploadFile = File(...)):
    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    prediction = predict_image(file_location)
    return {"prediction": prediction}

@app.post("/cure-advice/")
async def cure_advice(data: dict):
    deficiency = data.get('deficiency', '')
    # Call Ollama (local or remote) for advice
    try:
        ollama_url = "http://localhost:11434/api/generate"  # Adjust if needed
        prompt = f"What should a farmer do to cure {deficiency} in rice plants? Give practical, step-by-step advice."
        payload = {"model": "llama3.2", "prompt": prompt, "stream": True}
        response = requests.post(ollama_url, json=payload, timeout=60)
        advice = ""
        if response.ok:
            import json
            for line in response.text.splitlines():
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    print(obj.get('response', ''))  # Print only the response field
                    advice += obj.get('response', '')
                except Exception:
                    continue
            if not advice:
                advice = 'No advice received.'
        else:
            advice = 'Could not get advice from Ollama.'
    except Exception as e:
        advice = f'Error contacting Ollama: {e}'
    return {"advice": advice}

@app.post("/translate/")
async def translate(data: dict):
    text = data.get('text', '')
    target_language = data.get('target_language', 'tamil')
    
    if not text:
        return JSONResponse({"error": "No text provided"}, status_code=400)
    
    try:
        ollama_url = "http://localhost:11434/api/generate"
        prompt = f"Translate the following text to {target_language}. Only provide the translation, no explanations:\n\n{text}"
        payload = {"model": "llama3.2", "prompt": prompt, "stream": True}
        response = requests.post(ollama_url, json=payload, timeout=60)
        translated_text = ""
        if response.ok:
            import json
            for line in response.text.splitlines():
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    translated_text += obj.get('response', '')
                except Exception:
                    continue
            if not translated_text:
                translated_text = 'No translation received.'
        else:
            translated_text = 'Could not get translation from Ollama.'
    except Exception as e:
        translated_text = f'Error contacting Ollama: {e}'
    return {"translated_text": translated_text}

@app.post("/weather/")
async def weather_analysis(data: dict):
    lat = data.get('lat')
    lon = data.get('lon')
    
    if lat is None or lon is None:
        return JSONResponse({"error": "Latitude and longitude required"}, status_code=400)
    
    try:
        # Get weather data from Open-Meteo (no API key needed)
        weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&timezone=auto"
        weather_response = requests.get(weather_url, timeout=10)
        
        if not weather_response.ok:
            return JSONResponse({"error": "Failed to fetch weather data", "details": weather_response.text}, status_code=500)
        
        weather_data = weather_response.json()
        current = weather_data.get('current', {})
        
        temp = current.get('temperature_2m', 'N/A')
        humidity = current.get('relative_humidity_2m', 'N/A')
        precipitation = current.get('precipitation', 'N/A')
        wind_speed = current.get('wind_speed_10m', 'N/A')
        
        # Generate analysis using Ollama
        weather_summary = f"Temperature: {temp}°C, Humidity: {humidity}%, Precipitation: {precipitation}mm, Wind Speed: {wind_speed} km/h"
        
        try:
            ollama_url = "http://localhost:11434/api/generate"
            prompt = f"Based on the current weather conditions ({weather_summary}), provide brief advice for rice farmers on what they should do or watch out for. Keep it practical and concise."
            payload = {"model": "llama3.2", "prompt": prompt, "stream": True}
            ollama_response = requests.post(ollama_url, json=payload, timeout=60)
            analysis = ""
            if ollama_response.ok:
                import json
                for line in ollama_response.text.splitlines():
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        obj = json.loads(line)
                        analysis += obj.get('response', '')
                    except Exception:
                        continue
                if not analysis:
                    analysis = weather_summary
            else:
                analysis = weather_summary
        except Exception:
            analysis = weather_summary
            
        return {
            "weather": {
                "temperature": temp,
                "humidity": humidity,
                "precipitation": precipitation,
                "wind_speed": wind_speed
            },
            "analysis": analysis
        }
    except Exception as e:
        return JSONResponse({"error": "Error fetching weather data", "details": str(e)}, status_code=500)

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
        model = genai.GenerativeModel('models/gemini-2.5-flash')
        response = model.generate_content(full_prompt)
        
        # Check if response has text
        if hasattr(response, 'text') and response.text:
            return {"response": response.text}
        else:
            # Handle cases where response might be blocked or empty
            return {"response": "I apologize, but I couldn't generate a response. Please try rephrasing your question."}
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"Chat error: {error_details}")
        return JSONResponse({"error": "Error getting response from AI", "details": str(e)}, status_code=500)
