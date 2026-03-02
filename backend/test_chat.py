import google.generativeai as genai

genai.configure(api_key='AIzaSyDU9oXYYTrlvvc1lDDZmN7xRQqZ9b9EK4E')

try:
    model = genai.GenerativeModel('models/gemini-2.5-flash')
    response = model.generate_content('Hello, how are you?')
    print("Success!")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
    print(f"Error type: {type(e)}")
    import traceback
    traceback.print_exc()
