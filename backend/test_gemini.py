import google.generativeai as genai

genai.configure(api_key='AIzaSyDU9oXYYTrlvvc1lDDZmN7xRQqZ9b9EK4E')

print("Available models:")
for m in genai.list_models():
    if 'generateContent' in m.supported_generation_methods:
        print(f"- {m.name}")
