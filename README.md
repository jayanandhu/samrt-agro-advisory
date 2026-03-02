# 🌾 LeafLogics - Rice Plant Nutrient Deficiency Detection

An AI-powered agricultural application that detects nutrient deficiencies in rice plants and provides intelligent recommendations for treatment.

## 🌟 Features

- **🔍 Nutrient Deficiency Detection**: Uses deep learning (MobileNetV2) to identify Nitrogen, Phosphorus, and Potassium deficiencies
- **🤖 AI Advisory**: Gemini AI provides detailed treatment recommendations
- **🌦️ Weather Analysis**: Real-time weather data integration for location-based insights
- **🗺️ Fertilizer Shop Locator**: Find nearby fertilizer shops with contact information
- **💬 Intelligent Chatbot**: Agricultural assistant for farmer queries
- **🌐 Multi-language Support**: Translate recommendations into local languages
- **📸 Image Upload**: Easy-to-use interface for uploading plant images

## 🛠️ Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **TensorFlow/Keras** - Deep learning model
- **Google Gemini AI** - Natural language recommendations
- **OpenWeather API** - Weather data integration

### Frontend
- **React.js** - Interactive user interface
- **Axios** - API communication
- **CSS3** - Responsive design

## 📁 Project Structure

```
leaflogics/
├── backend/
│   ├── app/
│   │   ├── main.py          # Full application API
│   │   └── main_demo.py     # Demo version API
│   ├── main.py              # Backend entry point
│   ├── train_model.py       # Model training script
│   ├── fertilizer_shops.json
│   └── plant_nutrient_model_mobilenetv2.h5  # Trained model (not in repo)
├── frontend/
│   ├── src/
│   │   ├── App.js           # Main application
│   │   ├── AppDemo.js       # Demo application
│   │   └── index.js
│   ├── public/
│   └── package.json
├── rice_plant_lacks_nutrients/  # Training dataset (not in repo)
│   ├── Nitrogen(N)/
│   ├── Phosphorus(P)/
│   └── Potassium(K)/
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites
- Python 3.8+
- Node.js 14+
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
```

3. Activate the virtual environment:
```bash
# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate
```

4. Install dependencies:
```bash
pip install fastapi uvicorn tensorflow pillow numpy python-multipart requests google-generativeai
```

5. Add your API keys in `backend/app/main.py`:
```python
GEMINI_API_KEY = "your-gemini-api-key"
OPENWEATHER_API_KEY = "your-openweather-api-key"
```

6. Run the backend server:
```bash
python -m uvicorn app.main:app --reload --port 8000
```

Backend will be available at: `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

Frontend will open at: `http://localhost:3000`

## 🎯 Usage

1. **Upload Image**: Click "Choose File" and select a rice plant leaf image
2. **Analyze**: Click the "🔍 Analyze" button
3. **View Results**: 
   - Detected nutrient deficiency
   - AI-generated treatment recommendations
   - Weather analysis (if location provided)
4. **Additional Features**:
   - Find nearby fertilizer shops
   - Chat with the agricultural assistant
   - Translate recommendations

## 🎬 Demo Mode

For a simplified demo with only core features, see [RUN_DEMO.md](RUN_DEMO.md)

## 🧠 Model Training

To train the model with your own dataset:

1. Organize images in the following structure:
```
rice_plant_lacks_nutrients/
├── Nitrogen(N)/
├── Phosphorus(P)/
└── Potassium(K)/
```

2. Run the training script:
```bash
cd backend
python train_model.py
```

The trained model will be saved as `plant_nutrient_model_mobilenetv2.h5`

## 🔑 API Endpoints

### Main Endpoints
- `POST /analyze` - Analyze plant image for deficiency detection
- `POST /chat` - Chat with AI agricultural assistant
- `GET /weather/{location}` - Get weather data
- `GET /shops/{location}` - Find nearby fertilizer shops

### Demo Endpoints (port 8001)
- `POST /analyze` - Basic deficiency detection with recommendations

## 📝 Environment Variables

Create a `.env` file in the backend directory:
```env
GEMINI_API_KEY=your_gemini_api_key_here
OPENWEATHER_API_KEY=your_openweather_api_key_here
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

Developed for agricultural technology innovation

## 🙏 Acknowledgments

- Rice plant dataset for model training
- Google Gemini AI for intelligent recommendations
- OpenWeather for weather data
- TensorFlow team for the deep learning framework

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

**Note**: Model file (`.h5`) and training dataset are not included in the repository due to size constraints. Train your own model using `train_model.py` or contact the author for the pre-trained model.
