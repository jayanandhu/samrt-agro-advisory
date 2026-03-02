import React, { useState } from 'react';
import bgImage from './assests/1.jpg';
import ReactMarkdown from 'react-markdown';

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [prediction, setPrediction] = useState('');
  const [advice, setAdvice] = useState('');
  const [loading, setLoading] = useState(false);
  const [weather, setWeather] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [translatedAdvice, setTranslatedAdvice] = useState('');
  const [translating, setTranslating] = useState(false);
  const [currentLang, setCurrentLang] = useState('english');
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [fertilizerShops, setFertilizerShops] = useState([]);
  const [loadingShops, setLoadingShops] = useState(false);
  const [showReferenceImages, setShowReferenceImages] = useState(false);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    setSelectedFile(file);
    setPrediction('');
    setAdvice('');
    if (file) {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview(null);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setPreview(null);
    setPrediction('');
    setAdvice('');
    setTranslatedAdvice('');
    setCurrentLang('english');
    setWeather(null);
    setFertilizerShops([]);
    setLoading(false);
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleTranslate = async (targetLang) => {
    if (!advice) return;
    setTranslating(true);
    setCurrentLang(targetLang);
    
    if (targetLang === 'english') {
      setTranslatedAdvice('');
      setTranslating(false);
      return;
    }
    
    try {
      const res = await fetch('http://localhost:8000/translate/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: advice, target_language: targetLang }),
      });
      const data = await res.json();
      if (res.ok) {
        setTranslatedAdvice(data.translated_text);
      } else {
        alert('Translation failed');
      }
    } catch (err) {
      alert('Error contacting translation service');
    }
    setTranslating(false);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    try {
      const res = await fetch('http://localhost:8000/predict/', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      setPrediction(data.prediction);
      
      const adviceRes = await fetch('http://localhost:8000/cure-advice/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deficiency: data.prediction }),
      });
      const adviceData = await adviceRes.json();
      setAdvice(adviceData.advice);
      
      // Fetch nearby fertilizer shops
      fetchNearbyShops();
    } catch (err) {
      setPrediction('Error during prediction.');
      setAdvice('');
    }
    setLoading(false);
  };

  const fetchNearbyShops = async () => {
    setLoadingShops(true);
    try {
      const res = await fetch('http://localhost:8000/fertilizer-shops/nearby/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 6 }),
      });
      const data = await res.json();
      if (res.ok) {
        setFertilizerShops(data.shops);
      }
    } catch (err) {
      console.error('Error fetching shops:', err);
    }
    setLoadingShops(false);
  };

  const handleGetWeather = () => {
    if (!navigator.geolocation) {
      alert('Geolocation not supported by your browser');
      return;
    }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      try {
        // Open-Meteo doesn't need an API key!
        const res = await fetch('http://localhost:8000/weather/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lon }),
        });
        const data = await res.json();
        if (res.ok) {
          setWeather(data.analysis);
        } else {
          alert(data.error || data.details || 'Failed to get weather');
        }
      } catch (err) {
        alert('Error contacting weather API');
      }
      setGettingLocation(false);
    }, (err) => {
      alert('Location permission denied or unavailable');
      setGettingLocation(false);
    });
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    
    const userMessage = { role: 'user', content: chatInput };
    setChatMessages([...chatMessages, userMessage]);
    setChatInput('');
    setChatLoading(true);
    
    try {
      const res = await fetch('http://localhost:8000/chat/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: chatInput }),
      });
      const data = await res.json();
      if (res.ok) {
        const botMessage = { role: 'bot', content: data.response };
        setChatMessages([...chatMessages, userMessage, botMessage]);
      } else {
        const errorMessage = { role: 'bot', content: 'Sorry, I encountered an error. Please try again.' };
        setChatMessages([...chatMessages, userMessage, errorMessage]);
      }
    } catch (err) {
      const errorMessage = { role: 'bot', content: 'Error connecting to chatbot service.' };
      setChatMessages([...chatMessages, userMessage, errorMessage]);
    }
    setChatLoading(false);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        fontFamily: 'Segoe UI, Arial, sans-serif',
        padding: '40px 20px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{
        maxWidth: 700,
        width: '100%',
        background: 'rgba(255,255,255,0.98)',
        borderRadius: 20,
        boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
        padding: '40px',
        boxSizing: 'border-box',
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <h1 style={{ 
            color: '#1a7f5a', 
            margin: '0 0 12px 0',
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: '-0.5px'
          }}>
            🌾 Plant Nutrition Deficiency Predictor
          </h1>
          <p style={{ 
            color: '#666', 
            margin: 0,
            fontSize: 16,
            lineHeight: 1.6,
            maxWidth: 500,
            marginLeft: 'auto',
            marginRight: 'auto'
          }}>
            Upload a rice plant leaf image to detect nutrient deficiency and receive AI-powered cure recommendations.
          </p>
        </div>

        {/* File Upload Section */}
        <div style={{
          background: '#f8f9fa',
          borderRadius: 12,
          padding: 24,
          marginBottom: 24,
          border: '2px dashed #d1d5db'
        }}>
          <label 
            htmlFor="file-input" 
            style={{
              display: 'block',
              marginBottom: 12,
              fontSize: 14,
              fontWeight: 600,
              color: '#333'
            }}
          >
            Upload the image of paddy leaf
          </label>
          <input
            id="file-input"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ 
              width: '100%',
              padding: 12,
              borderRadius: 8,
              border: '2px solid #e0e0e0',
              fontSize: 14,
              backgroundColor: 'white',
              cursor: 'pointer',
              boxSizing: 'border-box',
              marginBottom: 12
            }}
          />
          <button
            onClick={() => setShowReferenceImages(true)}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
              boxShadow: '0 3px 10px rgba(156,39,176,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            📸 View Reference Images (How to take photos)
          </button>
        </div>

        {/* Preview Image */}
        {preview && (
          <div style={{ 
            textAlign: 'center',
            marginBottom: 24
          }}>
            <p style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#555',
              marginBottom: 12
            }}>
              Image Preview
            </p>
            <img
              src={preview}
              alt="Leaf Preview"
              style={{
                maxWidth: '100%',
                maxHeight: 300,
                borderRadius: 12,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                border: '3px solid #1a7f5a',
              }}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ 
          display: 'flex', 
          gap: 12,
          marginBottom: 24,
          flexWrap: 'wrap'
        }}>
          <button
            onClick={handleUpload}
            disabled={!selectedFile || loading}
            style={{
              flex: 1,
              minWidth: 150,
              background: !selectedFile || loading 
                ? '#d1d5db' 
                : 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '14px 28px',
              fontSize: 16,
              fontWeight: 600,
              cursor: !selectedFile || loading ? 'not-allowed' : 'pointer',
              boxShadow: !selectedFile || loading ? 'none' : '0 4px 12px rgba(26,127,90,0.3)',
              transition: 'all 0.3s',
              opacity: !selectedFile || loading ? 0.6 : 1
            }}
          >
            {loading ? '⏳ Analyzing...' : '🔍 Analyze Leaf'}
          </button>
          <button
            onClick={handleClear}
            style={{
              flex: 1,
              minWidth: 150,
              background: 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '14px 28px',
              fontSize: 16,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(231,76,60,0.3)',
              transition: 'all 0.3s',
            }}
          >
            🗑️ Clear All
          </button>
          <button
            onClick={handleGetWeather}
            disabled={gettingLocation}
            style={{
              minWidth: 200,
              background: 'linear-gradient(135deg, #2196F3 0%, #1976D2 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '14px 20px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(25,118,210,0.2)'
            }}
          >
            {gettingLocation ? '📍 Getting location...' : '📍 Use My Location for Weather'}
          </button>
        </div>

        {/* Prediction Result */}
        {prediction && (
          <div style={{ 
            background: 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)',
            borderRadius: 12, 
            padding: 24, 
            marginBottom: 24,
            border: '2px solid #28a745',
            boxShadow: '0 2px 8px rgba(40,167,69,0.2)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: 12
            }}>
              <span style={{ fontSize: 28, marginRight: 12 }}>🌿</span>
              <h2 style={{ 
                color: '#155724', 
                margin: 0,
                fontSize: 22,
                fontWeight: 700
              }}>
                Detection Result
              </h2>
            </div>
            <p style={{ 
              fontSize: 19, 
              fontWeight: 600, 
              color: '#155724', 
              margin: 0,
              padding: '12px 16px',
              background: 'rgba(255,255,255,0.6)',
              borderRadius: 8,
              border: '1px solid #28a745'
            }}>
              {prediction}
            </p>
            
            {/* Fertilizer Buying Links */}
            <div style={{
              marginTop: 16,
              padding: 16,
              background: 'rgba(255,255,255,0.8)',
              borderRadius: 8,
              border: '1px solid #28a745'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                marginBottom: 12
              }}>
                <span style={{ fontSize: 20, marginRight: 8 }}>🛒</span>
                <h3 style={{ 
                  color: '#155724', 
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 600
                }}>
                  Buy Recommended Fertilizers
                </h3>
              </div>
              <p style={{ fontSize: 14, color: '#495057', marginBottom: 12 }}>
                Get the right fertilizers delivered to your farm:
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a
                  href={`https://www.amazon.in/s?k=${encodeURIComponent(prediction + ' fertilizer for rice')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '10px 20px',
                    background: '#FF9900',
                    color: '#fff',
                    textDecoration: 'none',
                    borderRadius: 8,
                    fontSize: 14,
                    fontWeight: 600,
                    boxShadow: '0 2px 6px rgba(255,153,0,0.3)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                  onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                >
                  🛍️ Amazon India
                </a>
                <a
                  href={`https://www.flipkart.com/search?q=${encodeURIComponent(prediction + ' fertilizer')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '10px 20px',
                    background: '#2874f0',
                    color: '#fff',
                    textDecoration: 'none',
                    borderRadius: 8,
                    fontSize: 14,
                    fontWeight: 600,
                    boxShadow: '0 2px 6px rgba(40,116,240,0.3)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                  onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                >
                  🛒 Flipkart
                </a>
                <a
                  href={`https://www.bighaat.com/search?q=${encodeURIComponent(prediction)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '10px 20px',
                    background: '#00a651',
                    color: '#fff',
                    textDecoration: 'none',
                    borderRadius: 8,
                    fontSize: 14,
                    fontWeight: 600,
                    boxShadow: '0 2px 6px rgba(0,166,81,0.3)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                  onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                >
                  🌾 BigHaat
                </a>
                <a
                  href="https://www.kisanshop.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '10px 20px',
                    background: '#ff6b35',
                    color: '#fff',
                    textDecoration: 'none',
                    borderRadius: 8,
                    fontSize: 14,
                    fontWeight: 600,
                    boxShadow: '0 2px 6px rgba(255,107,53,0.3)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                  onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                >
                  🚜 KisanShop
                </a>
              </div>
            </div>
          </div>
        )}

        {/* AI Advice */}
        {advice && (
          <div style={{ marginBottom: 16, display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={() => handleTranslate('english')}
              disabled={translating}
              style={{
                padding: '10px 20px',
                fontSize: 14,
                fontWeight: 600,
                borderRadius: 8,
                border: currentLang === 'english' ? '2px solid #2196F3' : '2px solid #ddd',
                background: currentLang === 'english' ? '#e3f2fd' : '#fff',
                color: currentLang === 'english' ? '#0d47a1' : '#666',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              English
            </button>
            <button
              onClick={() => handleTranslate('tamil')}
              disabled={translating}
              style={{
                padding: '10px 20px',
                fontSize: 14,
                fontWeight: 600,
                borderRadius: 8,
                border: currentLang === 'tamil' ? '2px solid #2196F3' : '2px solid #ddd',
                background: currentLang === 'tamil' ? '#e3f2fd' : '#fff',
                color: currentLang === 'tamil' ? '#0d47a1' : '#666',
                cursor: translating ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {translating && currentLang === 'tamil' ? 'Translating...' : 'தமிழ் (Tamil)'}
            </button>
            <button
              onClick={() => handleTranslate('hindi')}
              disabled={translating}
              style={{
                padding: '10px 20px',
                fontSize: 14,
                fontWeight: 600,
                borderRadius: 8,
                border: currentLang === 'hindi' ? '2px solid #2196F3' : '2px solid #ddd',
                background: currentLang === 'hindi' ? '#e3f2fd' : '#fff',
                color: currentLang === 'hindi' ? '#0d47a1' : '#666',
                cursor: translating ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {translating && currentLang === 'hindi' ? 'Translating...' : 'हिंदी (Hindi)'}
            </button>
          </div>
        )}
        {advice && (
          <div style={{ 
            background: 'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)',
            borderRadius: 12, 
            padding: 24,
            border: '2px solid #2196F3',
            boxShadow: '0 2px 8px rgba(33,150,243,0.2)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: 16
            }}>
              <span style={{ fontSize: 28, marginRight: 12 }}>💡</span>
              <h2 style={{ 
                color: '#0d47a1', 
                margin: 0,
                fontSize: 22,
                fontWeight: 700
              }}>
                AI Treatment Recommendations
              </h2>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.8)',
              borderRadius: 10,
              padding: 20
            }}>
              <ReactMarkdown
                children={translatedAdvice || advice}
                components={{
                  h1: ({node, ...props}) => <h1 style={{fontSize: 24, color: '#0d47a1', marginTop: 16, marginBottom: 12, fontWeight: 700}} {...props} />,
                  h2: ({node, ...props}) => <h2 style={{fontSize: 22, color: '#1565c0', marginTop: 14, marginBottom: 10, fontWeight: 700}} {...props} />,
                  h3: ({node, ...props}) => <h3 style={{fontSize: 20, color: '#1976d2', marginTop: 12, marginBottom: 8, fontWeight: 600}} {...props} />,
                  h4: ({node, ...props}) => <h4 style={{fontSize: 18, color: '#1a7f5a', marginTop: 10, marginBottom: 8, fontWeight: 600}} {...props} />,
                  p: ({node, ...props}) => <p style={{marginBottom: 14, lineHeight: 1.7, color: '#212529', fontSize: 15}} {...props} />,
                  ul: ({node, ...props}) => <ul style={{marginBottom: 14, paddingLeft: 28, lineHeight: 1.7}} {...props} />,
                  ol: ({node, ...props}) => <ol style={{marginBottom: 14, paddingLeft: 28, lineHeight: 1.7}} {...props} />,
                  li: ({node, ...props}) => <li style={{marginBottom: 8, lineHeight: 1.7, color: '#212529'}} {...props} />,
                  strong: ({node, ...props}) => <strong style={{color: '#1a7f5a', fontWeight: 700}} {...props} />,
                  em: ({node, ...props}) => <em style={{color: '#495057', fontStyle: 'italic'}} {...props} />,
                  code: ({node, inline, ...props}) => 
                    inline 
                      ? <code style={{background: '#f8f9fa', borderRadius: 4, padding: '3px 7px', fontSize: 14, color: '#e83e8c', border: '1px solid #dee2e6'}} {...props} />
                      : <code style={{display: 'block', background: '#f8f9fa', borderRadius: 8, padding: 16, fontSize: 14, overflowX: 'auto', marginBottom: 14, border: '1px solid #dee2e6', lineHeight: 1.5}} {...props} />,
                  blockquote: ({node, ...props}) => <blockquote style={{borderLeft: '4px solid #2196F3', paddingLeft: 20, marginLeft: 0, marginBottom: 14, color: '#495057', fontStyle: 'italic', background: '#f8f9fa', padding: '12px 12px 12px 20px', borderRadius: 4}} {...props} />,
                  a: ({node, ...props}) => <a style={{color: '#2196F3', textDecoration: 'underline', fontWeight: 500}} target="_blank" rel="noopener noreferrer" {...props} />,
                  hr: ({node, ...props}) => <hr style={{border: 'none', borderTop: '2px solid #dee2e6', margin: '20px 0'}} {...props} />,
                }}
              />
            </div>
          </div>
        )}

        {/* Weather Widget */}
        {weather && (
          <div style={{
            background: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',
            borderRadius: 12,
            padding: 20,
            marginTop: 18,
            border: '2px solid #ffb74d'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 26, marginRight: 12 }}>☁️</span>
              <h2 style={{ color: '#e65100', margin: 0, fontSize: 20 }}>Weather Analysis & Recommendations</h2>
            </div>
            <p style={{ marginTop: 6, marginBottom: 12, color: '#6d4c41' }}>{weather.summary}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <h4 style={{ margin: '6px 0 8px 0' }}>Recent Rainfall</h4>
                {weather.historical.map((h) => (
                  <div key={h.date} style={{ fontSize: 14, color: '#5d4037' }}>{h.date}: {h.precipitation_mm} mm</div>
                ))}
              </div>
              <div>
                <h4 style={{ margin: '6px 0 8px 0' }}>Upcoming</h4>
                {weather.forecast.map((d) => (
                  <div key={d.date} style={{ fontSize: 14, color: '#5d4037', marginBottom: 8 }}>
                    <strong>{d.date}</strong>: {Math.round(d.temp_min)}° / {Math.round(d.temp_max)}° — Rain chance: {Math.round(d.rain_probability * 100)}%
                  </div>
                ))}
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              <h4 style={{ margin: '6px 0 8px 0' }}>Recommendation</h4>
              {weather.recommendation.map((r, i) => (
                <div key={i} style={{ fontSize: 14, color: '#3e2723', marginBottom: 6 }}>• {r}</div>
              ))}
            </div>
          </div>
        )}

        {/* Fertilizer Shops */}
        {fertilizerShops.length > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
            borderRadius: 12,
            padding: 20,
            marginTop: 18,
            border: '2px solid #66bb6a'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 26, marginRight: 12 }}>🏪</span>
              <h2 style={{ color: '#2e7d32', margin: 0, fontSize: 20 }}>Nearby Fertilizer Shops</h2>
            </div>
            <p style={{ marginTop: 6, marginBottom: 16, color: '#1b5e20', fontSize: 14 }}>
              Purchase required fertilizers from these shops in Salem:
            </p>
            <div style={{ display: 'grid', gap: 12 }}>
              {fertilizerShops.map((shop) => (
                <div key={shop.id} style={{
                  background: '#fff',
                  borderRadius: 8,
                  padding: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  borderLeft: '4px solid #43a047'
                }}>
                  <h3 style={{ margin: '0 0 6px 0', fontSize: 16, color: '#1b5e20' }}>{shop.name}</h3>
                  <p style={{ margin: '0 0 10px 0', fontSize: 14, color: '#424242', lineHeight: 1.5 }}>
                    📍 {shop.address}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {shop.area && (
                      <span style={{ 
                        display: 'inline-block',
                        padding: '4px 10px',
                        background: '#c8e6c9',
                        borderRadius: 12,
                        fontSize: 12,
                        color: '#2e7d32',
                        fontWeight: 500
                      }}>
                        {shop.area}
                      </span>
                    )}
                    <button
                      onClick={() => {
                        const address = encodeURIComponent(`${shop.address}, Salem, Tamil Nadu`);
                        window.open(`https://www.google.com/maps/dir/?api=1&destination=${address}`, '_blank');
                      }}
                      style={{
                        padding: '6px 14px',
                        background: 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      🗺️ Get Directions
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating Chat Button */}
      <div style={{ position: 'fixed', bottom: 30, right: 30, zIndex: 1000 }}>
        {/* Tooltip Popup */}
        {!showChatbot && (
          <div style={{
            position: 'absolute',
            bottom: '100%',
            right: 0,
            marginBottom: 12,
            background: '#1a7f5a',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 500,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            animation: 'bounce 2s infinite'
          }}>
            Click me to chat and solve queries
            <div style={{
              position: 'absolute',
              top: '100%',
              right: 20,
              width: 0,
              height: 0,
              borderLeft: '8px solid transparent',
              borderRight: '8px solid transparent',
              borderTop: '8px solid #1a7f5a'
            }}></div>
          </div>
        )}
        
        <button
          onClick={() => setShowChatbot(!showChatbot)}
          style={{
            width: 65,
            height: 65,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)',
            border: 'none',
            boxShadow: '0 6px 20px rgba(26, 127, 90, 0.4)',
            cursor: 'pointer',
            fontSize: 28,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s'
          }}
        >
          {showChatbot ? '✕' : '💬'}
        </button>
      </div>

      {/* Chatbot Window */}
      {showChatbot && (
        <div style={{
          position: 'fixed',
          bottom: 110,
          right: 30,
          width: 380,
          height: 500,
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          zIndex: 1000
        }}>
          {/* Chat Header */}
          <div style={{
            background: 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)',
            color: '#fff',
            padding: 20,
            fontWeight: 700,
            fontSize: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}>
            <span>🌾</span>
            <span>Farming Assistant</span>
          </div>

          {/* Chat Messages */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: 16,
            background: '#f8f9fa',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            {chatMessages.length === 0 && (
              <div style={{
                textAlign: 'center',
                color: '#666',
                fontSize: 14,
                marginTop: 20
              }}>
                👋 Hi! Ask me anything about farming, crops, or plant health!
              </div>
            )}
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '75%',
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: msg.role === 'user' 
                    ? 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)'
                    : '#fff',
                  color: msg.role === 'user' ? '#fff' : '#333',
                  fontSize: 14,
                  lineHeight: 1.5,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                  wordWrap: 'break-word'
                }}
              >
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            ))}
            {chatLoading && (
              <div style={{
                alignSelf: 'flex-start',
                padding: '10px 14px',
                borderRadius: 12,
                background: '#fff',
                boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                fontSize: 14,
                color: '#666'
              }}>
                ⏳ Thinking...
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div style={{
            padding: 16,
            background: '#fff',
            borderTop: '1px solid #e0e0e0',
            display: 'flex',
            gap: 10
          }}>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask about farming..."
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 20,
                border: '2px solid #e0e0e0',
                fontSize: 14,
                outline: 'none',
                transition: 'border 0.3s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#1a7f5a'}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
            />
            <button
              onClick={handleSendMessage}
              disabled={!chatInput.trim() || chatLoading}
              style={{
                background: chatInput.trim() && !chatLoading 
                  ? 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)'
                  : '#d1d5db',
                color: '#fff',
                border: 'none',
                borderRadius: 20,
                padding: '10px 20px',
                fontSize: 16,
                fontWeight: 600,
                cursor: chatInput.trim() && !chatLoading ? 'pointer' : 'not-allowed',
                transition: 'all 0.3s'
              }}
            >
              ➤
            </button>
          </div>
        </div>
      )}

      {/* Reference Images Modal */}
      {showReferenceImages && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: 20,
          overflow: 'auto'
        }}>
          <div style={{
            maxWidth: 900,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            background: '#fff',
            borderRadius: 20,
            padding: 40,
            boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowReferenceImages(false)}
              style={{
                position: 'absolute',
                top: 15,
                right: 15,
                width: 35,
                height: 35,
                borderRadius: '50%',
                border: 'none',
                background: '#e74c3c',
                color: '#fff',
                fontSize: 20,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ✕
            </button>

            <h2 style={{ 
              color: '#1a7f5a', 
              marginBottom: 20,
              fontSize: 28,
              textAlign: 'center'
            }}>
              📸 How to Take Perfect Paddy Leaf Photos
            </h2>

            <p style={{ 
              fontSize: 16, 
              color: '#555', 
              marginBottom: 30,
              textAlign: 'center',
              lineHeight: 1.6
            }}>
              Follow these guidelines to ensure accurate nutrient deficiency detection
            </p>

            {/* Guidelines */}
            <div style={{ marginBottom: 30 }}>
              <h3 style={{ color: '#2e7d32', marginBottom: 15, fontSize: 20 }}>✅ Good Photo Guidelines:</h3>
              <ul style={{ fontSize: 15, color: '#444', lineHeight: 2, paddingLeft: 20 }}>
                <li><strong>Close-up view:</strong> Focus on individual leaves showing clear details</li>
                <li><strong>Good lighting:</strong> Take photos in natural daylight (avoid harsh shadows)</li>
                <li><strong>Clear focus:</strong> Ensure the leaf is sharp and not blurry</li>
                <li><strong>Show symptoms:</strong> Include leaves with visible discoloration or deficiency signs</li>
                <li><strong>Clean background:</strong> Hold leaf against plain background or include minimal background</li>
                <li><strong>Multiple angles:</strong> Capture both top and bottom of the leaf if possible</li>
              </ul>
            </div>

            <div style={{ marginBottom: 30 }}>
              <h3 style={{ color: '#c62828', marginBottom: 15, fontSize: 20 }}>❌ Avoid:</h3>
              <ul style={{ fontSize: 15, color: '#444', lineHeight: 2, paddingLeft: 20 }}>
                <li>Blurry or out-of-focus images</li>
                <li>Photos taken in very low light or at night</li>
                <li>Wide shots showing entire field (too far away)</li>
                <li>Leaves covered with water droplets or dirt</li>
                <li>Heavily damaged or pest-infected leaves that hide nutrient symptoms</li>
              </ul>
            </div>

            {/* Example Reference Images */}
            <div style={{ marginBottom: 30 }}>
              <h3 style={{ color: '#2e7d32', marginBottom: 15, fontSize: 20 }}>📷 Reference Examples:</h3>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
                gap: 15 
              }}>
                <div style={{ 
                  border: '3px solid #4caf50', 
                  borderRadius: 10, 
                  padding: 10,
                  textAlign: 'center',
                  background: '#f1f8f4'
                }}>
                  <img 
                    src="/reference-images/Screenshot 2026-02-04 232445.png" 
                    alt="Reference 1"
                    style={{ 
                      width: '100%',
                      height: 180, 
                      objectFit: 'cover',
                      borderRadius: 8,
                      marginBottom: 10,
                      border: '2px solid #66bb6a'
                    }}
                  />
                  <p style={{ margin: 0, fontSize: 13, color: '#2e7d32', fontWeight: 600 }}>✅ Good Example 1</p>
                </div>

                <div style={{ 
                  border: '3px solid #4caf50', 
                  borderRadius: 10, 
                  padding: 10,
                  textAlign: 'center',
                  background: '#f1f8f4'
                }}>
                  <img 
                    src="/reference-images/Screenshot 2026-02-04 232459.png" 
                    alt="Reference 2"
                    style={{ 
                      width: '100%',
                      height: 180, 
                      objectFit: 'cover',
                      borderRadius: 8,
                      marginBottom: 10,
                      border: '2px solid #66bb6a'
                    }}
                  />
                  <p style={{ margin: 0, fontSize: 13, color: '#2e7d32', fontWeight: 600 }}>✅ Good Example 2</p>
                </div>

                <div style={{ 
                  border: '3px solid #4caf50', 
                  borderRadius: 10, 
                  padding: 10,
                  textAlign: 'center',
                  background: '#f1f8f4'
                }}>
                  <img 
                    src="/reference-images/Screenshot 2026-02-04 232507.png" 
                    alt="Reference 3"
                    style={{ 
                      width: '100%',
                      height: 180, 
                      objectFit: 'cover',
                      borderRadius: 8,
                      marginBottom: 10,
                      border: '2px solid #66bb6a'
                    }}
                  />
                  <p style={{ margin: 0, fontSize: 13, color: '#2e7d32', fontWeight: 600 }}>✅ Good Example 3</p>
                </div>

                <div style={{ 
                  border: '3px solid #4caf50', 
                  borderRadius: 10, 
                  padding: 10,
                  textAlign: 'center',
                  background: '#f1f8f4'
                }}>
                  <img 
                    src="/reference-images/Screenshot 2026-02-04 232516.png" 
                    alt="Reference 4"
                    style={{ 
                      width: '100%',
                      height: 180, 
                      objectFit: 'cover',
                      borderRadius: 8,
                      marginBottom: 10,
                      border: '2px solid #66bb6a'
                    }}
                  />
                  <p style={{ margin: 0, fontSize: 13, color: '#2e7d32', fontWeight: 600 }}>✅ Good Example 4</p>
                </div>
              </div>
            </div>

            {/* Continue Button */}
            <button
              onClick={() => setShowReferenceImages(false)}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #1a7f5a 0%, #2ecc71 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                padding: '16px 32px',
                fontSize: 18,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(26,127,90,0.4)',
                marginTop: 10
              }}
            >
              ✓ Continue to Upload Photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;