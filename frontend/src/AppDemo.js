import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import bgImage from './assests/1.jpg';

function AppDemo() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [prediction, setPrediction] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [advice, setAdvice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    setSelectedFile(file);
    setPrediction('');
    setAdvice('');
    setConfidence(0);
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
    setConfidence(0);
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('Please select an image first');
      return;
    }
    
    setLoading(true);
    setPrediction('');
    setAdvice('');
    
    try {
      // Step 1: Deficiency Detection
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const predictRes = await fetch('http://localhost:8001/predict/', {
        method: 'POST',
        body: formData,
      });
      
      if (!predictRes.ok) {
        throw new Error('Prediction failed');
      }
      
      const predictData = await predictRes.json();
      setPrediction(predictData.prediction);
      setConfidence(predictData.confidence);
      
      // Step 2: AI Advisory Recommendations
      const adviceRes = await fetch('http://localhost:8001/cure-advice/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deficiency: predictData.prediction }),
      });
      
      if (!adviceRes.ok) {
        throw new Error('Failed to get AI recommendations');
      }
      
      const adviceData = await adviceRes.json();
      setAdvice(adviceData.advice);
      
    } catch (err) {
      alert(`Error: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url(${bgImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed',
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '15px',
        padding: '30px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
      }}>
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '30px',
          borderBottom: '3px solid #2e7d32',
          paddingBottom: '20px'
        }}>
          <h1 style={{
            color: '#2e7d32',
            fontSize: '2.5em',
            margin: '0 0 10px 0',
            fontWeight: 'bold'
          }}>
            🌾 LeafLogics Demo
          </h1>
          <p style={{
            color: '#555',
            fontSize: '1.2em',
            margin: '0'
          }}>
            AI-Powered Plant Deficiency Detection & Treatment Recommendations
          </p>
        </div>

        {/* Upload Section */}
        <div style={{
          backgroundColor: '#f5f5f5',
          padding: '25px',
          borderRadius: '10px',
          marginBottom: '25px'
        }}>
          <h2 style={{ color: '#2e7d32', marginTop: '0' }}>📸 Upload Plant Image</h2>
          
          <div style={{ marginBottom: '20px' }}>
            <input
              id="file-input"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{
                padding: '10px',
                fontSize: '16px',
                border: '2px solid #2e7d32',
                borderRadius: '5px',
                marginRight: '10px'
              }}
            />
            <button
              onClick={handleUpload}
              disabled={!selectedFile || loading}
              style={{
                padding: '12px 30px',
                fontSize: '16px',
                backgroundColor: loading ? '#ccc' : '#2e7d32',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: loading ? 'not-allowed' : 'pointer',
                marginRight: '10px',
                fontWeight: 'bold'
              }}
            >
              {loading ? '⏳ Analyzing...' : '🔍 Analyze'}
            </button>
            <button
              onClick={handleClear}
              style={{
                padding: '12px 30px',
                fontSize: '16px',
                backgroundColor: '#d32f2f',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              🗑️ Clear
            </button>
          </div>

          {preview && (
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <img
                src={preview}
                alt="Preview"
                style={{
                  maxWidth: '400px',
                  maxHeight: '400px',
                  borderRadius: '10px',
                  border: '3px solid #2e7d32',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
                }}
              />
            </div>
          )}
        </div>

        {/* Detection Results */}
        {prediction && (
          <div style={{
            backgroundColor: '#e8f5e9',
            padding: '25px',
            borderRadius: '10px',
            marginBottom: '25px',
            border: '2px solid #2e7d32'
          }}>
            <h2 style={{ color: '#2e7d32', marginTop: '0' }}>🎯 Detection Result</h2>
            <div style={{
              fontSize: '1.5em',
              fontWeight: 'bold',
              color: '#1b5e20',
              marginBottom: '10px'
            }}>
              Deficiency Detected: {prediction}
            </div>
            <div style={{
              fontSize: '1.2em',
              color: '#555'
            }}>
              Confidence: {confidence}%
            </div>
          </div>
        )}

        {/* AI Recommendations */}
        {advice && (
          <div style={{
            backgroundColor: '#fff8e1',
            padding: '25px',
            borderRadius: '10px',
            border: '2px solid #f57c00'
          }}>
            <h2 style={{ color: '#f57c00', marginTop: '0' }}>💡 AI Treatment Recommendations</h2>
            <div style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '8px',
              lineHeight: '1.8',
              fontSize: '1.05em',
              color: '#333'
            }}>
              <ReactMarkdown>{advice}</ReactMarkdown>
            </div>
          </div>
        )}

        {/* Instructions */}
        {!prediction && !loading && (
          <div style={{
            backgroundColor: '#e3f2fd',
            padding: '20px',
            borderRadius: '10px',
            marginTop: '25px',
            border: '2px solid #1976d2'
          }}>
            <h3 style={{ color: '#1976d2', marginTop: '0' }}>📋 How to Use:</h3>
            <ol style={{ color: '#555', lineHeight: '1.8' }}>
              <li>Click "Choose File" and select an image of a rice plant leaf</li>
              <li>Click "🔍 Analyze" to detect nutrient deficiency</li>
              <li>View the AI-powered treatment recommendations</li>
              <li>Click "🗑️ Clear" to analyze another image</li>
            </ol>
          </div>
        )}

        {/* Footer */}
        <div style={{
          marginTop: '30px',
          textAlign: 'center',
          color: '#888',
          fontSize: '0.9em',
          paddingTop: '20px',
          borderTop: '1px solid #ddd'
        }}>
          <p>LeafLogics - Empowering Farmers with AI Technology</p>
        </div>
      </div>
    </div>
  );
}

export default AppDemo;
