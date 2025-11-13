from flask import Flask, request, jsonify, send_from_directory
from cryptography.fernet import Fernet
from flask_cors import CORS
from stegano import lsb
import os
import base64
import wave
import cv2
import numpy as np

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:3000"}})

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

### 🔹 BASE64 PADDING FIX ###
def fix_base64_padding(b64_string):
    """Ensure Base64 string has correct padding."""
    missing_padding = len(b64_string) % 4
    if missing_padding:
        b64_string += "=" * (4 - missing_padding)
    return b64_string

### 🔹 KEY SPLITTING & RECONSTRUCTION ###
def split_key_flexible(key, num_parts=3):
    """Split key into num_parts parts using Base64 encoding."""
    key_b64 = base64.urlsafe_b64encode(key).decode()
    key_length = len(key_b64)
    base_size = key_length // num_parts
    remainder = key_length % num_parts

    key_parts = []
    start = 0
    for i in range(num_parts):
        extra_byte = 1 if i < remainder else 0
        end = start + base_size + extra_byte
        key_part = key_b64[start:end].strip()
        key_parts.append(key_part)
        start = end

    print(f"🔹 Original Encryption Key (Base64): {key_b64}")  # DEBUG
    print(f"🔹 Split Keys: {key_parts}")  # DEBUG
    return key_parts

def reconstruct_key(parts):
    """Reconstruct key from Base64 encoded parts."""
    try:
        key_b64 = "".join(parts).strip()
        key_b64 = fix_base64_padding(key_b64)  # 🔹 Fix Base64 padding before decoding
        print(f"🔹 Reconstructed Key (Base64): {key_b64}")  # DEBUG
        reconstructed_key = base64.urlsafe_b64decode(key_b64)
        print(f"🔹 Reconstructed Key (Decoded): {reconstructed_key}")  # DEBUG
        return reconstructed_key
    except Exception as e:
        print("❌ Key reconstruction failed:", str(e))
        return None

### 🔹 IMAGE STEGANOGRAPHY ###
def hide_key_in_image(input_image, key_part, output_path):
    """Hides a key part inside an image using LSB steganography (stegano)."""
    try:
        # stegano.lsb.hide accepts path or PIL image; pass path
        secret_image = lsb.hide(input_image, key_part)
        secret_image.save(output_path)
        return output_path
    except Exception as e:
        print("❌ Error hiding key part (image):", str(e))
        return None

def extract_key_from_image(encoded_image_path):
    """Extracts hidden key part from an image file (path)."""
    try:
        hidden_key = lsb.reveal(encoded_image_path)
        print(f"🔹 Extracted Key from Image: {hidden_key}")  # DEBUG
        return hidden_key.strip() if hidden_key else ""
    except Exception as e:
        print("❌ Error extracting key part (image):", str(e))
        return ""

### 🔹 AUDIO STEGANOGRAPHY ###
def hide_key_in_audio(audio_path, key_part, output_path):
    """
    Hides a key part in a WAV audio file using LSB.
    Format: [16-bit length header][key bytes]
    """
    try:
        with wave.open(audio_path, "rb") as audio:
            params = audio.getparams()
            frames = bytearray(audio.readframes(audio.getnframes()))

        # header: 16-bit length (number of bytes of key_part)
        length = len(key_part)
        header = format(length, '016b')  # 16-bit header
        key_bin = header + ''.join(format(ord(char), '08b') for char in key_part)
        key_length = len(key_bin)

        if key_length > len(frames):
            print("❌ Error: Key (with header) is too large for the audio file.")
            return None

        for i in range(key_length):
            frames[i] = (frames[i] & 0xFE) | int(key_bin[i])

        with wave.open(output_path, "wb") as encoded_audio:
            encoded_audio.setparams(params)
            encoded_audio.writeframes(bytes(frames))

        return output_path
    except Exception as e:
        print("❌ Error hiding key in audio:", str(e))
        return None

def extract_key_from_audio(audio_path):
    """
    Extracts a hidden key part from a WAV audio file using the 16-bit header.
    """
    try:
        with wave.open(audio_path, "rb") as encoded_audio:
            total_frames = encoded_audio.getnframes()
            frames = list(encoded_audio.readframes(total_frames))

        # First read 16 bits to know length:
        if len(frames) < 16:
            print("❌ Error: audio file too small to contain header")
            return ""

        header_bits = ''.join(str(frames[i] & 1) for i in range(16))
        key_length_bytes = int(header_bits, 2)
        total_needed_bits = 16 + key_length_bytes * 8

        if len(frames) < total_needed_bits:
            print("❌ Error: audio does not contain enough frames for the declared key length")
            # Try to extract what we can
            total_needed_bits = min(len(frames), total_needed_bits)

        key_bin = ''.join(str(frames[i] & 1) for i in range(total_needed_bits))
        # drop the header
        key_payload = key_bin[16:]
        key_part = ''.join(chr(int(key_payload[i:i+8], 2)) for i in range(0, len(key_payload), 8))

        print(f"🔹 Extracted Key from Audio (Decoded): {key_part.strip()}")  # DEBUG
        return key_part.strip()
    except Exception as e:
        print("❌ Error extracting key from audio:", str(e))
        return ""

### 🔹VIDEO STEGANOGRAPHY ###

def hide_key_in_video(video_path, key_part, output_path):
    """
    Hide a key part in video using frame extraction + PNG embedding.
    This ensures truly lossless storage.
    """
    try:
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            print("❌ Error: Cannot open video file")
            return None

        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps == 0 or np.isnan(fps):
            fps = 25.0

        # Build binary payload: 32-bit length header + key bytes
        length = len(key_part)
        header = format(length, '032b')
        key_bin = header + ''.join(format(ord(c), '08b') for c in key_part)
        total_bits = len(key_bin)
        
        print(f"🔹 Video Steg - Key length: {length}, Total bits to embed: {total_bits}")

        # Read first frame only and embed data
        ret, frame = cap.read()
        if not ret:
            cap.release()
            print("❌ Error: Cannot read first frame")
            return None
        
        # Store remaining frames
        remaining_frames = []
        while True:
            ret, next_frame = cap.read()
            if not ret:
                break
            remaining_frames.append(next_frame)
        
        cap.release()

        # Embed data in first frame using PNG (lossless)
        h, w, c = frame.shape
        flat = frame.flatten()
        
        if total_bits > len(flat):
            print(f"❌ Error: First frame too small. Need {total_bits} bits, have {len(flat)} pixels")
            return None
        
        # Embed bits
        for i in range(total_bits):
            flat[i] = (int(flat[i]) & 0xFE) | int(key_bin[i])
        
        # Reshape back
        modified_frame = flat.reshape((h, w, c))
        
        # Save as PNG first (lossless)
        temp_png = os.path.join(os.path.dirname(output_path), "temp_encoded_frame.png")
        cv2.imwrite(temp_png, modified_frame)
        
        # Verify we can read it back correctly
        test_frame = cv2.imread(temp_png)
        test_flat = test_frame.flatten()
        test_bits = ''.join(str(int(test_flat[i]) & 1) for i in range(32))
        test_length = int(test_bits, 2)
        
        if test_length != length:
            print(f"❌ Error: PNG verification failed. Expected {length}, got {test_length}")
            return None
        
        print(f"✅ PNG verification passed: {test_length} bytes")
        
        # Now create video with a LOSSLESS codec. 
        # 'png ' (Motion PNG) is usually the safest bet for OpenCV to preserve pixel values exactly.
        output_path_avi = output_path.replace('.mp4', '.avi')

        # Try Motion PNG first (Lossless)
        fourcc = cv2.VideoWriter_fourcc(*'png ') 

        out = cv2.VideoWriter(output_path_avi, fourcc, fps, (width, height))

        if not out.isOpened():
            # Fallback to FFV1 (Another lossless standard)
            print("⚠️ Motion PNG not available, trying FFV1...")
            fourcc = cv2.VideoWriter_fourcc(*'ffv1')
            out = cv2.VideoWriter(output_path_avi, fourcc, fps, (width, height))
        out = cv2.VideoWriter(output_path_avi, fourcc, fps, (width, height))
        
        if not out.isOpened():
            # Fallback to MJPEG with high quality
            print("⚠️ XVID not available, trying high-quality MJPEG...")
            fourcc = cv2.VideoWriter_fourcc(*'MJPG')
            out = cv2.VideoWriter(output_path_avi, fourcc, fps, (width, height))
        
        if not out.isOpened():
            print("❌ Error: Cannot initialize video writer")
            return None
        
        # Write encoded frame
        out.write(modified_frame)
        
        # Write remaining frames
        for remaining_frame in remaining_frames:
            out.write(remaining_frame)
        
        out.release()
        
        # Clean up temp PNG
        if os.path.exists(temp_png):
            os.remove(temp_png)
        
        frame_count = 1 + len(remaining_frames)
        print(f"✅ Key hidden in video successfully: {output_path_avi} ({frame_count} frames)")
        return output_path_avi

    except Exception as e:
        print("❌ Error hiding key in video:", str(e))
        import traceback
        traceback.print_exc()
        return None


def extract_key_from_video(video_path):
    """
    Extract hidden key from first frame of video.
    """
    try:
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            print("❌ Error: Cannot open encoded video file")
            return ""

        # Read first frame
        ret, frame = cap.read()
        cap.release()
        
        if not ret:
            print("❌ Error: Cannot read first frame")
            return ""
        
        # Extract bits from first frame
        flat = frame.flatten()
        
        # Read 32-bit header
        header_bits = ''.join(str(int(flat[i]) & 1) for i in range(32))
        key_length_bytes = int(header_bits, 2)
        
        print(f"🔹 Video Extract - Header parsed: {key_length_bytes} bytes")
        
        if key_length_bytes == 0 or key_length_bytes > 1000:
            print(f"❌ Error: Invalid key length in header: {key_length_bytes}")
            return ""
        
        total_needed_bits = 32 + key_length_bytes * 8
        
        if total_needed_bits > len(flat):
            print(f"❌ Error: Frame too small for declared key length")
            return ""
        
        # Extract payload bits
        payload_bits = ''.join(str(int(flat[i]) & 1) for i in range(32, total_needed_bits))
        
        # Convert binary to characters
        key_part = ''
        for i in range(0, len(payload_bits), 8):
            byte = payload_bits[i:i+8]
            key_part += chr(int(byte, 2))

        print(f"🔹 Extracted Key from Video: '{key_part}'")
        return key_part.strip()

    except Exception as e:
        print("❌ Error extracting key from video:", str(e))
        import traceback
        traceback.print_exc()
        return ""


### 🔹USE ONLY FIRST FRAME AS PNG ###
def hide_key_in_video_png_only(video_path, key_part, output_path):
    """
    Alternative: Save only the first frame with embedded data as PNG.
    Most reliable but loses video format.
    """
    try:
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return None

        ret, frame = cap.read()
        cap.release()
        
        if not ret:
            return None

        # Build binary payload
        length = len(key_part)
        header = format(length, '032b')
        key_bin = header + ''.join(format(ord(c), '08b') for c in key_part)
        
        # Embed in frame
        flat = frame.flatten()
        for i in range(len(key_bin)):
            flat[i] = (int(flat[i]) & 0xFE) | int(key_bin[i])
        
        modified_frame = flat.reshape(frame.shape)
        
        # Save as PNG (guaranteed lossless)
        output_path_png = output_path.replace('.avi', '.png').replace('.mp4', '.png')
        cv2.imwrite(output_path_png, modified_frame)
        
        print(f"✅ Key hidden in PNG: {output_path_png}")
        return output_path_png
        
    except Exception as e:
        print("❌ Error:", str(e))
        return None


def extract_key_from_video_png_only(image_path):
    """Extract from PNG that was saved from video frame."""
    try:
        frame = cv2.imread(image_path)
        if frame is None:
            return ""
        
        flat = frame.flatten()
        
        # Read header
        header_bits = ''.join(str(int(flat[i]) & 1) for i in range(32))
        key_length = int(header_bits, 2)
        
        if key_length == 0 or key_length > 1000:
            return ""
        
        # Extract payload
        total_bits = 32 + key_length * 8
        payload_bits = ''.join(str(int(flat[i]) & 1) for i in range(32, total_bits))
        
        key_part = ''
        for i in range(0, len(payload_bits), 8):
            key_part += chr(int(payload_bits[i:i+8], 2))
        
        return key_part.strip()
        
    except Exception as e:
        return ""
            
### 🔹ENCRYPTION ROUTE ###
@app.route('/encrypt', methods=['POST'])
def encrypt():
    """Encrypt data and hide key parts in image, video and audio."""
    if 'data' not in request.form:
        return jsonify({"error": "No data provided"}), 400

    data = request.form['data']

    # Generate a new key for encryption
    encryption_key = Fernet.generate_key()
    cipher = Fernet(encryption_key)
    encrypted_data = cipher.encrypt(data.encode()).decode()

    # Split the key into 3 parts
    key_parts = split_key_flexible(encryption_key)

    # Process image (1 part)
    uploaded_image = request.files.get('image')
    if uploaded_image is None:
        return jsonify({"error": "Please upload an image (field name: 'image')"}), 400

    input_image_path = os.path.join(UPLOAD_FOLDER, "uploaded_image.png")
    encoded_image_path = os.path.join(UPLOAD_FOLDER, "encoded_image.png")
    uploaded_image.save(input_image_path)

    if hide_key_in_image(input_image_path, key_parts[0], encoded_image_path) is None:
        return jsonify({"error": "Failed to hide key part in image"}), 500

    encoded_image_url = f"http://localhost:5000/download/{os.path.basename(encoded_image_path)}"

    # Process video (1 part)
    uploaded_video = request.files.get('video')
    if uploaded_video is None:
        return jsonify({"error": "Please upload a video (field name: 'video')"}), 400

    # Save uploaded video preserving extension
    uploaded_video_filename = uploaded_video.filename or "uploaded_video"
    input_video_path = os.path.join(UPLOAD_FOLDER, f"uploaded_video_input{os.path.splitext(uploaded_video_filename)[1]}")
    encoded_video_path = os.path.join(UPLOAD_FOLDER, "encoded_video.avi")  # Changed to .avi for lossless

    uploaded_video.save(input_video_path)
    result_video_path = hide_key_in_video(input_video_path, key_parts[1], encoded_video_path)
    
    if result_video_path is None:
        return jsonify({"error": "Failed to hide key part in video"}), 500

    # Use the actual returned path
    encoded_video_url = f"http://localhost:5000/download/{os.path.basename(result_video_path)}"

    # Process audio (1 part)
    uploaded_audio = request.files.get('audio')
    if uploaded_audio is None:
        return jsonify({"error": "Please upload an audio file (WAV) (field name: 'audio')"}), 400

    input_audio_path = os.path.join(UPLOAD_FOLDER, "uploaded_audio.wav")
    encoded_audio_path = os.path.join(UPLOAD_FOLDER, "encoded_audio.wav")

    uploaded_audio.save(input_audio_path)
    if hide_key_in_audio(input_audio_path, key_parts[2], encoded_audio_path) is None:
        return jsonify({"error": "Failed to hide key part in audio"}), 500

    return jsonify({
        "ciphertext": encrypted_data,
        "encoded_image": encoded_image_url,
        "encoded_video": encoded_video_url,
        "encoded_audio": f"http://localhost:5000/download/{os.path.basename(encoded_audio_path)}"
    })

### 🔹 DECRYPTION ROUTE ###
@app.route('/decrypt', methods=['POST'])
def decrypt():
    """Decrypt data using extracted key parts from image, video and audio."""
    if 'ciphertext' not in request.form:
        return jsonify({"error": "Ciphertext missing"}), 400

    encrypted_data = request.form['ciphertext']

    # Process image: save uploaded file and extract
    uploaded_image = request.files.get('encoded_image')
    if uploaded_image is None:
        return jsonify({"error": "Please upload encoded_image file (field name: 'encoded_image')"}), 400
    saved_encoded_image = os.path.join(UPLOAD_FOLDER, "uploaded_encoded_image.png")
    uploaded_image.save(saved_encoded_image)
    extracted_image_key = extract_key_from_image(saved_encoded_image)
    if extracted_image_key == "":
        return jsonify({"error": "Failed to extract key part from image"}), 500

    # Process video: save uploaded file and extract
    uploaded_video = request.files.get('encoded_video')
    if uploaded_video is None:
        return jsonify({"error": "Please upload encoded_video file (field name: 'encoded_video')"}), 400
    uploaded_video_filename = uploaded_video.filename or "uploaded_encoded_video"
    saved_encoded_video = os.path.join(UPLOAD_FOLDER, f"uploaded_encoded_video{os.path.splitext(uploaded_video_filename)[1]}")
    uploaded_video.save(saved_encoded_video)
    extracted_video_key = extract_key_from_video(saved_encoded_video)
    if extracted_video_key == "":
        return jsonify({"error": "Failed to extract key part from video"}), 500

    # Process audio: save uploaded file and extract
    uploaded_audio = request.files.get('encoded_audio')
    if uploaded_audio is None:
        return jsonify({"error": "Please upload encoded_audio file (field name: 'encoded_audio')"}), 400
    saved_encoded_audio = os.path.join(UPLOAD_FOLDER, "uploaded_encoded_audio.wav")
    uploaded_audio.save(saved_encoded_audio)
    extracted_audio_key = extract_key_from_audio(saved_encoded_audio)
    if extracted_audio_key == "":
        return jsonify({"error": "Failed to extract key part from audio"}), 500

    extracted_parts = [extracted_image_key, extracted_video_key, extracted_audio_key]
    print(f"🔹 Extracted Key Parts: {extracted_parts}")  # DEBUG

    reconstructed_key = reconstruct_key(extracted_parts)
    if reconstructed_key is None:
        return jsonify({"error": "Failed to reconstruct key"}), 500

    try:
        cipher = Fernet(reconstructed_key)
        decrypted_data = cipher.decrypt(encrypted_data.encode()).decode()
    except Exception as e:
        print("❌ Decryption failed:", str(e))
        return jsonify({"error": "Decryption failed"}), 500

    return jsonify({"decrypted_text": decrypted_data})

### 🔹 FILE DOWNLOAD ROUTE ###
@app.route('/download/<filename>')
def download_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename, as_attachment=True)

if __name__ == '__main__':
    app.run(debug=True)
