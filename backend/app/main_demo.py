from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import numpy as np
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image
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
CLASS_INDICES = {0: 'Nitrogen(N)', 1: 'Phosphorus(P)', 2: 'Potassium(K)'}

def predict_image(img_path):
    img = image.load_img(img_path, target_size=(224, 224))
    x = image.img_to_array(img)
    x = np.expand_dims(x, axis=0)
    x = x / 255.0
    preds = model.predict(x)
    class_idx = np.argmax(preds, axis=1)[0]
    confidence = float(np.max(preds))
    return CLASS_INDICES.get(class_idx, 'Unknown'), confidence

@app.post("/predict/")
async def predict(file: UploadFile = File(...)):
    """Deficiency Detection - Predict nutrient deficiency from plant image"""
    file_location = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    prediction, confidence = predict_image(file_location)
    
    return {
        "prediction": prediction,
        "confidence": round(confidence * 100, 2)
    }

@app.post("/cure-advice/")
async def cure_advice(data: dict):
    """AI Advisory - Get treatment recommendations using Gemini AI"""
    deficiency = data.get('deficiency', '')
    
    if not deficiency:
        return {"advice": "No deficiency information provided."}
    
    try:
        # Create a comprehensive prompt for agricultural advice
        prompt = f"""As an expert agricultural consultant, provide detailed advice for treating {deficiency} deficiency in rice plants.

Please include:
1. **Immediate Actions**: What farmers should do right away
2. **Fertilizer Recommendations**: Specific fertilizers and application rates
3. **Application Methods**: How to apply the treatment
4. **Timeline**: Expected recovery time
5. **Prevention Tips**: How to prevent this deficiency in future crops

Keep the advice practical and easy to follow for farmers."""

        # Use Gemini API for AI-powered recommendations
        model = genai.GenerativeModel('models/gemini-2.0-flash-exp')
        response = model.generate_content(prompt)
        
        if hasattr(response, 'text') and response.text:
            advice = response.text
        else:
            advice = "Unable to generate advice at this moment. Please try again."
            
    except Exception as e:
        advice = f"Error generating AI advice: {str(e)}\n\nBasic recommendation: For {deficiency} deficiency, apply appropriate fertilizer containing this nutrient and consult with local agricultural experts."
    
    return {"advice": advice}

@app.get("/")
async def root():
    return {
        "message": "LeafLogics Demo API - Deficiency Detection & AI Advisory",
        "endpoints": {
            "/predict/": "Upload plant image for deficiency detection",
            "/cure-advice/": "Get AI-powered treatment recommendations"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
