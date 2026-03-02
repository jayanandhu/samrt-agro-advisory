import requests
import json

# Test the chat endpoint
url = "http://localhost:8000/chat/"
data = {"message": "What is rice farming?"}

try:
    response = requests.post(url, json=data)
    print(f"Status code: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
