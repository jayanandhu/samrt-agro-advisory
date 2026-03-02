# LeafLogics Demo - Quick Start Guide

This demo version includes **ONLY** the core features:
1. ✅ **Deficiency Detection** - AI model identifies nutrient deficiencies
2. ✅ **AI Advisory Recommendations** - Gemini AI provides treatment advice

## Setup Instructions

### Backend Setup (Demo Server on Port 8001)

1. Open a terminal in the `backend` folder:
   ```powershell
   cd backend
   ```

2. Run the demo server:
   ```powershell
   python -m uvicorn app.main_demo:app --reload --port 8001
   ```

   The demo API will run on: `http://localhost:8001`

### Frontend Setup (Demo UI)

1. Open **ANOTHER** terminal in the `frontend` folder:
   ```powershell
   cd frontend
   ```

2. Temporarily update `src/index.js` to use the demo:
   - Open `frontend/src/index.js`
   - Change line: `import App from './App';`
   - To: `import App from './AppDemo';`

3. Start the frontend:
   ```powershell
   npm start
   ```

   The demo app will open at: `http://localhost:3000`

## Using the Demo

1. **Upload Image**: Click "Choose File" and select a rice plant leaf image
2. **Analyze**: Click the "🔍 Analyze" button
3. **View Results**: 
   - See the detected deficiency (Nitrogen/Phosphorus/Potassium)
   - Read AI-generated treatment recommendations
4. **Clear**: Click "🗑️ Clear" to test another image

## Switching Back to Full Version

To return to your original full application:

1. **Stop the demo backend** (Ctrl+C in the backend terminal)

2. **Restore frontend/src/index.js**:
   - Change back to: `import App from './App';`

3. **Restart your original backend**:
   ```powershell
   cd backend
   python -m uvicorn app.main:app --reload --port 8000
   ```

## What's Different in Demo?

### ✅ Included:
- Plant deficiency detection (ML model)
- AI treatment recommendations (Gemini)

### ❌ Removed for Demo:
- Translation features
- Weather analysis
- Fertilizer shop finder
- Chatbot
- Reference images
- All Ollama dependencies

## Troubleshooting

**Backend won't start?**
- Make sure TensorFlow and other dependencies are installed
- Check that the model file exists: `backend/plant_nutrient_model_mobilenetv2.h5`

**Frontend won't connect?**
- Verify backend is running on port 8001
- Check console for CORS errors

**No AI recommendations?**
- Verify Gemini API key is valid in `backend/app/main_demo.py`

## Notes

- Your original files (`main.py` and `App.js`) are **NOT modified**
- Demo runs on different port (8001) so both can coexist
- Perfect for quick demonstrations without extra features
