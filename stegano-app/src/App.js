import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "./contexts/AuthContext";
import { useNavigate } from "react-router-dom";

function App() {
  const [inputText, setInputText] = useState("");
  const [ciphertext, setCiphertext] = useState("");
  const [encodedImage, setEncodedImage] = useState("");
  const [encodedVideo, setEncodedVideo] = useState("");
  const [encodedAudio, setEncodedAudio] = useState("");
  const [decryptedText, setDecryptedText] = useState("");
  const [error, setError] = useState("");
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);
  const [audio, setAudio] = useState(null);
  const [decodedImage, setDecodedImage] = useState(null);
  const [decodedVideo, setDecodedVideo] = useState(null);
  const [decodedAudio, setDecodedAudio] = useState(null);
  const [loading, setLoading] = useState(false);

  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (err) {
      console.error("Failed to logout:", err);
    }
  };

  const handleImageChange = (event) => {
    setImage(event.target.files[0]);
  };

  const handleVideoChange = (event) => {
    setVideo(event.target.files[0]);
  };

  const handleAudioChange = (event) => {
    setAudio(event.target.files[0]);
  };

  const handleDecodedImageChange = (event) => {
    setDecodedImage(event.target.files[0]);
  };

  const handleDecodedVideoChange = (event) => {
    setDecodedVideo(event.target.files[0]);
  };

  const handleDecodedAudioChange = (event) => {
    setDecodedAudio(event.target.files[0]);
  };

  const handleEncrypt = async () => {
    setError("");
    setDecryptedText("");
    setLoading(true);

    if (!inputText || !image || !video || !audio) {
      setError("Please enter text and upload an image, video, and audio file.");
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("data", inputText);
    formData.append("image", image);
    formData.append("video", video);
    formData.append("audio", audio);

    try {
      const response = await axios.post(
        "http://127.0.0.1:5000/encrypt",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      setCiphertext(response.data.ciphertext);
      setEncodedImage(response.data.encoded_image);
      setEncodedVideo(response.data.encoded_video);
      setEncodedAudio(response.data.encoded_audio);
    } catch (err) {
      const errorMessage = err.response?.data?.error || "Error encrypting data";
      setError(errorMessage);
      console.error("Full error:", err);
      console.error("Error response:", err.response?.data);
    }
    setLoading(false);
  };

  const handleDecrypt = async () => {
    setError("");
    setDecryptedText("");
    setLoading(true);

    if (!ciphertext || !decodedImage || !decodedVideo || !decodedAudio) {
      setError(
        "Please enter ciphertext and upload encoded image, video, and audio files."
      );
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("ciphertext", ciphertext);
    formData.append("encoded_image", decodedImage);
    formData.append("encoded_video", decodedVideo);
    formData.append("encoded_audio", decodedAudio);

    try {
      const response = await axios.post(
        "http://127.0.0.1:5000/decrypt",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      setDecryptedText(response.data.decrypted_text);
    } catch (err) {
      const errorMessage = err.response?.data?.error || "Error decrypting data";
      setError(errorMessage);
      console.error("Full error:", err);
      console.error("Error response:", err.response?.data);
    }
    setLoading(false);
  };

  return (
    <div className="app-container">
      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="nav-content">
          <div className="nav-left">
            <div className="logo">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L2 7L12 12L22 7L12 2Z"
                  fill="#667eea"
                  stroke="#667eea"
                  strokeWidth="2"
                />
                <path
                  d="M2 17L12 22L22 17"
                  stroke="#667eea"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M2 12L12 17L22 12"
                  stroke="#667eea"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="logo-text">SteganoSecure</span>
            </div>
          </div>
          <div className="nav-right">
            <div className="user-info">
              <div className="user-avatar">
                {currentUser?.email?.charAt(0).toUpperCase()}
              </div>
              <span className="user-email">{currentUser?.email}</span>
            </div>
            <button onClick={handleLogout} className="logout-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M16 17L21 12L16 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 12H9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="main-content">
        {/* Hero Section */}
        <div className="hero-section">
          <h1 className="hero-title">Secure Data Encryption</h1>
          <p className="hero-subtitle">
            Hide your sensitive data using advanced steganography techniques
          </p>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="alert alert-error">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M12 8V12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="16" r="1" fill="currentColor" />
            </svg>
            {error}
          </div>
        )}

        {/* Main Grid */}
        <div className="cards-grid">
          {/* Encryption Card */}
          <div className="card encrypt-card">
            <div className="card-header">
              <div className="card-icon encrypt-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="11"
                    width="18"
                    height="11"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7V11"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="12" cy="16" r="1" fill="currentColor" />
                </svg>
              </div>
              <h2 className="card-title">Encrypt Data</h2>
            </div>

            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Secret Message</label>
                <textarea
                  className="form-textarea"
                  placeholder="Enter your secret message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows="4"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Cover Media</label>
                <div className="upload-grid">
                  {/* Image Upload */}
                  <div className="upload-box">
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleImageChange}
                      className="file-input"
                      id="encrypt-img"
                    />
                    <label htmlFor="encrypt-img" className="upload-label">
                      {image ? (
                        <div className="preview-container">
                          <img
                            src={URL.createObjectURL(image)}
                            alt="Preview"
                            className="preview-image"
                          />
                          <div className="preview-overlay">
                            <span>Change Image</span>
                          </div>
                        </div>
                      ) : (
                        <div className="upload-placeholder">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <circle
                              cx="8.5"
                              cy="8.5"
                              r="1.5"
                              fill="currentColor"
                            />
                            <path
                              d="M21 15L16 10L5 21"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>Image</span>
                        </div>
                      )}
                    </label>
                  </div>

                  {/* Video Upload */}
                  <div className="upload-box">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoChange}
                      className="file-input"
                      id="encrypt-video"
                    />
                    <label htmlFor="encrypt-video" className="upload-label">
                      {video ? (
                        <div className="file-selected">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="2"
                              y="6"
                              width="20"
                              height="12"
                              rx="2"
                              stroke="#667eea"
                              strokeWidth="2"
                            />
                            <path
                              d="M22 8.5L17 12L22 15.5V8.5Z"
                              fill="#667eea"
                            />
                          </svg>
                          <span className="file-name">{video.name}</span>
                        </div>
                      ) : (
                        <div className="upload-placeholder">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="2"
                              y="6"
                              width="20"
                              height="12"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <path
                              d="M22 8.5L17 12L22 15.5V8.5Z"
                              fill="currentColor"
                            />
                          </svg>
                          <span>Video</span>
                        </div>
                      )}
                    </label>
                  </div>

                  {/* Audio Upload */}
                  <div className="upload-box">
                    <input
                      type="file"
                      accept=".wav"
                      onChange={handleAudioChange}
                      className="file-input"
                      id="encrypt-audio"
                    />
                    <label htmlFor="encrypt-audio" className="upload-label">
                      {audio ? (
                        <div className="file-selected">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M9 18V5L21 3V16"
                              stroke="#667eea"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle
                              cx="6"
                              cy="18"
                              r="3"
                              stroke="#667eea"
                              strokeWidth="2"
                            />
                            <circle
                              cx="18"
                              cy="16"
                              r="3"
                              stroke="#667eea"
                              strokeWidth="2"
                            />
                          </svg>
                          <span className="file-name">{audio.name}</span>
                        </div>
                      ) : (
                        <div className="upload-placeholder">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M9 18V5L21 3V16"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle
                              cx="6"
                              cy="18"
                              r="3"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <circle
                              cx="18"
                              cy="16"
                              r="3"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                          <span>Audio</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              </div>

              <button
                onClick={handleEncrypt}
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="spinner"></div>
                    Encrypting...
                  </>
                ) : (
                  <>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 2L2 7L12 12L22 7L12 2Z"
                        fill="currentColor"
                      />
                      <path
                        d="M2 17L12 22L22 17M2 12L12 17L22 12"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                    Encrypt Data
                  </>
                )}
              </button>

              {ciphertext && (
                <div className="result-section">
                  <div className="result-box">
                    <label className="result-label">Ciphertext</label>
                    <div className="ciphertext-display">{ciphertext}</div>
                  </div>
                  <div className="download-section">
                    <p className="download-title">Download Encoded Files</p>
                    <div className="download-buttons">
                      {encodedImage && (
                        <a
                          href={encodedImage}
                          download="encoded_image.png"
                          className="download-btn"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <path
                              d="M7 10L12 15L17 10"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M12 15V3"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                          Image
                        </a>
                      )}
{encodedVideo && (
  <a
    href={encodedVideo}
    download="encoded_video.avi"
    className="download-btn"
  >
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M7 10L12 15L17 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 15V3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
    Video
  </a>
)}
                      {encodedAudio && (
                        <a
                          href={encodedAudio}
                          download="encoded_audio.wav"
                          className="download-btn"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <path
                              d="M7 10L12 15L17 10"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M12 15V3"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                          Audio
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Decryption Card */}
          <div className="card decrypt-card">
            <div className="card-header">
              <div className="card-icon decrypt-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="11"
                    width="18"
                    height="11"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M17 11V7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="2 2"
                  />
                  <circle cx="12" cy="16" r="1" fill="currentColor" />
                </svg>
              </div>
              <h2 className="card-title">Decrypt Data</h2>
            </div>

            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Ciphertext</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Paste your ciphertext here..."
                  value={ciphertext}
                  onChange={(e) => setCiphertext(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Encoded Media</label>
                <div className="upload-grid">
                  {/* Image Upload */}
                  <div className="upload-box">
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleDecodedImageChange}
                      className="file-input"
                      id="decrypt-img"
                    />
                    <label htmlFor="decrypt-img" className="upload-label">
                      {decodedImage ? (
                        <div className="preview-container">
                          <img
                            src={URL.createObjectURL(decodedImage)}
                            alt="Preview"
                            className="preview-image"
                          />
                          <div className="preview-overlay">
                            <span>Change Image</span>
                          </div>
                        </div>
                      ) : (
                        <div className="upload-placeholder">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <circle
                              cx="8.5"
                              cy="8.5"
                              r="1.5"
                              fill="currentColor"
                            />
                            <path
                              d="M21 15L16 10L5 21"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>Image</span>
                        </div>
                      )}
                    </label>
                  </div>

                  {/* Video Upload */}
                  <div className="upload-box">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleDecodedVideoChange}
                      className="file-input"
                      id="decrypt-video"
                    />
                    <label htmlFor="decrypt-video" className="upload-label">
                      {decodedVideo ? (
                        <div className="file-selected">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="2"
                              y="6"
                              width="20"
                              height="12"
                              rx="2"
                              stroke="#667eea"
                              strokeWidth="2"
                            />
                            <path
                              d="M22 8.5L17 12L22 15.5V8.5Z"
                              fill="#667eea"
                            />
                          </svg>
                          <span className="file-name">{decodedVideo.name}</span>
                        </div>
                      ) : (
                        <div className="upload-placeholder">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <rect
                              x="2"
                              y="6"
                              width="20"
                              height="12"
                              rx="2"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <path
                              d="M22 8.5L17 12L22 15.5V8.5Z"
                              fill="currentColor"
                            />
                          </svg>
                          <span>Video</span>
                        </div>
                      )}
                    </label>
                  </div>

                  {/* Audio Upload */}
                  <div className="upload-box">
                    <input
                      type="file"
                      accept=".wav"
                      onChange={handleDecodedAudioChange}
                      className="file-input"
                      id="decrypt-audio"
                    />
                    <label htmlFor="decrypt-audio" className="upload-label">
                      {decodedAudio ? (
                        <div className="file-selected">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M9 18V5L21 3V16"
                              stroke="#667eea"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle
                              cx="6"
                              cy="18"
                              r="3"
                              stroke="#667eea"
                              strokeWidth="2"
                            />
                            <circle
                              cx="18"
                              cy="16"
                              r="3"
                              stroke="#667eea"
                              strokeWidth="2"
                            />
                          </svg>
                          <span className="file-name">{decodedAudio.name}</span>
                        </div>
                      ) : (
                        <div className="upload-placeholder">
                          <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <path
                              d="M9 18V5L21 3V16"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle
                              cx="6"
                              cy="18"
                              r="3"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                            <circle
                              cx="18"
                              cy="16"
                              r="3"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                          <span>Audio</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              </div>

              <button
                onClick={handleDecrypt}
                className="btn btn-secondary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="spinner"></div>
                    Decrypting...
                  </>
                ) : (
                  <>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 2L2 7L12 12L22 7L12 2Z"
                        fill="currentColor"
                      />
                      <path
                        d="M2 17L12 22L22 17M2 12L12 17L22 12"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                    Decrypt Data
                  </>
                )}
              </button>

              {decryptedText && (
                <div className="result-section">
                  <div className="result-box success">
                    <label className="result-label">Decrypted Message</label>
                    <div className="decrypted-display">{decryptedText}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .app-container {
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
        }

        .navbar {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .nav-content {
          max-width: 1400px;
          margin: 0 auto;
          padding: 1rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .nav-left {
          display: flex;
          align-items: center;
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .logo-text {
          font-size: 1.5rem;
          font-weight: 700;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .nav-right {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }

        .user-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .user-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 1.1rem;
        }

        .user-email {
          font-size: 0.95rem;
          color: #555;
          font-weight: 500;
        }

        .logout-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.625rem 1.25rem;
          background: #ff4757;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .logout-btn:hover {
          background: #e84249;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(255, 71, 87, 0.3);
        }

        .main-content {
          max-width: 1400px;
          margin: 0 auto;
          padding: 2rem;
        }

        .hero-section {
          text-align: center;
          margin-bottom: 3rem;
          padding: 2rem 0;
        }

        .hero-title {
          font-size: 3rem;
          font-weight: 800;
          color: white;
          margin-bottom: 0.5rem;
          text-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
        }

        .hero-subtitle {
          font-size: 1.25rem;
          color: rgba(255, 255, 255, 0.9);
        }

        .alert {
          padding: 1rem 1.5rem;
          border-radius: 12px;
          margin-bottom: 2rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-weight: 500;
          animation: slideDown 0.3s ease;
        }

        .alert-error {
          background: rgba(255, 71, 87, 0.15);
          border: 2px solid #ff4757;
          color: #fff;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(600px, 1fr));
          gap: 2rem;
        }

        .card {
          background: white;
          border-radius: 20px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
          overflow: hidden;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }

        .card:hover {
          transform: translateY(-5px);
          box-shadow: 0 15px 50px rgba(0, 0, 0, 0.2);
        }

        .card-header {
          padding: 2rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .card-icon {
          width: 56px;
          height: 56px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .card-title {
          font-size: 1.75rem;
          font-weight: 700;
          color: white;
        }

        .card-body {
          padding: 2rem;
        }

        .form-group {
          margin-bottom: 1.75rem;
        }

        .form-label {
          display: block;
          font-size: 0.95rem;
          font-weight: 600;
          color: #333;
          margin-bottom: 0.75rem;
        }

        .form-input,
        .form-textarea {
          width: 100%;
          padding: 0.875rem 1.125rem;
          border: 2px solid #e1e8ed;
          border-radius: 10px;
          font-size: 0.95rem;
          font-family: inherit;
          transition: all 0.3s ease;
          background: #f8f9fa;
        }

        .form-input:focus,
        .form-textarea:focus {
          outline: none;
          border-color: #667eea;
          background: white;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .form-textarea {
          resize: vertical;
          min-height: 100px;
        }

        .upload-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        .upload-box {
          aspect-ratio: 1;
          position: relative;
        }

        .file-input {
          display: none;
        }

        .upload-label {
          display: block;
          height: 100%;
          cursor: pointer;
        }

        .upload-placeholder {
          height: 100%;
          border: 2px dashed #cbd5e0;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          color: #718096;
          transition: all 0.3s ease;
          background: #f8f9fa;
        }

        .upload-placeholder:hover {
          border-color: #667eea;
          color: #667eea;
          background: #f0f3ff;
        }

        .upload-placeholder span {
          font-size: 0.875rem;
          font-weight: 600;
        }

        .preview-container {
          position: relative;
          height: 100%;
          border-radius: 12px;
          overflow: hidden;
        }

        .preview-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .preview-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(102, 126, 234, 0.9);
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transition: opacity 0.3s ease;
          color: white;
          font-weight: 600;
        }

        .preview-container:hover .preview-overlay {
          opacity: 1;
        }

        .file-selected {
          height: 100%;
          border: 2px solid #667eea;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          background: #f0f3ff;
          padding: 1rem;
        }

        .file-name {
          font-size: 0.75rem;
          font-weight: 600;
          color: #667eea;
          text-align: center;
          word-break: break-word;
        }

        .btn {
          width: 100%;
          padding: 1rem;
          border: none;
          border-radius: 12px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          transition: all 0.3s ease;
          margin-top: 1.5rem;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }

        .btn-primary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
        }

        .btn-secondary {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          color: white;
          box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
        }

        .btn-secondary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(245, 87, 108, 0.5);
        }

        .spinner {
          width: 20px;
          height: 20px;
          border: 3px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .result-section {
          margin-top: 2rem;
          animation: slideUp 0.4s ease;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .result-box {
          padding: 1.5rem;
          background: #f8f9fa;
          border-radius: 12px;
          border: 2px solid #e1e8ed;
        }

        .result-box.success {
          background: #d4edda;
          border-color: #28a745;
        }

        .result-label {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
          color: #666;
          margin-bottom: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .ciphertext-display,
        .decrypted-display {
          font-family: 'Courier New', monospace;
          font-size: 0.95rem;
          color: #333;
          word-break: break-all;
          padding: 1rem;
          background: white;
          border-radius: 8px;
          border: 1px solid #e1e8ed;
        }

        .decrypted-display {
          color: #155724;
          background: #f0fff4;
          border-color: #28a745;
        }

        .download-section {
          margin-top: 1.5rem;
        }

        .download-title {
          font-size: 0.95rem;
          font-weight: 600;
          color: #333;
          margin-bottom: 1rem;
        }

        .download-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
        }

        .download-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.25rem;
          background: white;
          border: 2px solid #667eea;
          color: #667eea;
          border-radius: 8px;
          text-decoration: none;
          font-weight: 600;
          font-size: 0.9rem;
          transition: all 0.3s ease;
        }

        .download-btn:hover {
          background: #667eea;
          color: white;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        @media (max-width: 1024px) {
          .cards-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .nav-content {
            flex-direction: column;
            gap: 1rem;
          }

          .hero-title {
            font-size: 2rem;
          }

          .hero-subtitle {
            font-size: 1rem;
          }

          .upload-grid {
            grid-template-columns: 1fr;
          }

          .user-email {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
