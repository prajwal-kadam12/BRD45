"""
Flask Backend for Audio Transcription and Summarization
Provides REST API endpoints for:
- Audio transcription using OpenAI Whisper
- Text summarization using Facebook BART
"""
import os
import traceback
from pathlib import Path
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
import torch
from transformers import pipeline
import librosa
import config

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})  # Allow all origins for testing

# Global variables to cache models (loaded on first use)
speech_to_text_pipeline = None
summarizer_pipeline = None


def allowed_file(filename):
    """Check if file has an allowed extension"""
    return Path(filename).suffix.lower() in config.ALLOWED_EXTENSIONS


def load_transcription_model():
    """Load the Whisper ASR model (cached globally)"""
    global speech_to_text_pipeline
    if speech_to_text_pipeline is None:
        print(f"Loading ASR model ({config.WHISPER_MODEL})... This may take a moment.")
        speech_to_text_pipeline = pipeline(
            "automatic-speech-recognition",
            model=config.WHISPER_MODEL,
            chunk_length_s=config.CHUNK_LENGTH_S
        )
        print("ASR model loaded successfully!")
    return speech_to_text_pipeline


def load_summarization_model():
    """Load the BART summarization model (cached globally)"""
    global summarizer_pipeline
    if summarizer_pipeline is None:
        print(f"Loading Summarization model ({config.SUMMARIZATION_MODEL})...")
        summarizer_pipeline = pipeline(
            "summarization",
            model=config.SUMMARIZATION_MODEL
        )
        print("Summarization model loaded successfully!")
    return summarizer_pipeline


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'Audio Transcription Backend is running',
        'models_loaded': {
            'transcription': speech_to_text_pipeline is not None,
            'summarization': summarizer_pipeline is not None
        }
    }), 200


@app.route('/api/transcribe', methods=['POST'])
def transcribe_audio():
    """
    Transcribe an audio file
    
    Expected: multipart/form-data with 'audio' file
    Returns: JSON with transcription text
    """
    try:
        # Check if file is present
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio file provided'}), 400
        
        file = request.files['audio']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({
                'error': f'Invalid file type. Allowed: {", ".join(config.ALLOWED_EXTENSIONS)}'
            }), 400
        
        # Save the uploaded file
        filename = secure_filename(file.filename)
        file_path = config.UPLOAD_FOLDER / filename
        file.save(file_path)
        
        try:
            # Load the transcription model
            asr_pipeline = load_transcription_model()
            
            # Load and process the audio file
            print(f"Transcribing audio file: {filename}")
            audio_input, sampling_rate = librosa.load(
                str(file_path),
                sr=config.SAMPLING_RATE
            )
            
            # Perform transcription
            transcription_result = asr_pipeline(
                audio_input,
                return_timestamps=True
            )
            transcript = transcription_result['text']
            
            print(f"Transcription complete: {len(transcript)} characters")
            
            return jsonify({
                'success': True,
                'transcript': transcript,
                'filename': filename
            }), 200
            
        finally:
            # Clean up the uploaded file
            if file_path.exists():
                file_path.unlink()
    
    except Exception as e:
        print(f"Error during transcription: {str(e)}")
        traceback.print_exc()
        return jsonify({
            'error': 'Transcription failed',
            'details': str(e)
        }), 500


@app.route('/api/summarize', methods=['POST'])
def summarize_text():
    """
    Summarize text input
    
    Expected: JSON with 'text' field
    Returns: JSON with summary
    """
    try:
        data = request.get_json()
        
        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400
        
        text = data['text'].strip()
        
        if len(text) < 50:
            return jsonify({
                'error': 'Text too short for summarization (minimum 50 characters)'
            }), 400
        
        # Load the summarization model
        summarizer = load_summarization_model()
        
        # Generate summary
        print(f"Summarizing text: {len(text)} characters")
        summary_result = summarizer(
            text,
            max_length=config.SUMMARY_MAX_LENGTH,
            min_length=config.SUMMARY_MIN_LENGTH,
            do_sample=False
        )
        
        summary = summary_result[0]['summary_text']
        print(f"Summary generated: {len(summary)} characters")
        
        return jsonify({
            'success': True,
            'summary': summary
        }), 200
    
    except Exception as e:
        print(f"Error during summarization: {str(e)}")
        traceback.print_exc()
        return jsonify({
            'error': 'Summarization failed',
            'details': str(e)
        }), 500


@app.route('/api/process-audio', methods=['POST'])
def process_audio():
    """
    Process audio file: transcribe AND summarize in one call
    
    Expected: multipart/form-data with 'audio' file
    Returns: JSON with both transcript and summary
    """
    try:
        # Check if file is present
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio file provided'}), 400
        
        file = request.files['audio']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({
                'error': f'Invalid file type. Allowed: {", ".join(config.ALLOWED_EXTENSIONS)}'
            }), 400
        
        # Save the uploaded file
        filename = secure_filename(file.filename)
        file_path = config.UPLOAD_FOLDER / filename
        file.save(file_path)
        
        try:
            # Step 1: Transcribe
            asr_pipeline = load_transcription_model()
            
            print(f"Processing audio file: {filename}")
            audio_input, sampling_rate = librosa.load(
                str(file_path),
                sr=config.SAMPLING_RATE
            )
            
            transcription_result = asr_pipeline(
                audio_input,
                return_timestamps=True
            )
            transcript = transcription_result['text']
            print(f"Transcription complete: {len(transcript)} characters")
            
            # Step 2: Summarize (only if transcript is long enough)
            summary = None
            if len(transcript) >= 50:
                summarizer = load_summarization_model()
                summary_result = summarizer(
                    transcript,
                    max_length=config.SUMMARY_MAX_LENGTH,
                    min_length=config.SUMMARY_MIN_LENGTH,
                    do_sample=False
                )
                summary = summary_result[0]['summary_text']
                print(f"Summary generated: {len(summary)} characters")
            else:
                summary = "Text too short for summarization"
            
            return jsonify({
                'success': True,
                'transcript': transcript,
                'summary': summary,
                'filename': filename
            }), 200
            
        finally:
            # Clean up the uploaded file
            if file_path.exists():
                file_path.unlink()
    
    except Exception as e:
        print(f"Error during audio processing: {str(e)}")
        traceback.print_exc()
        return jsonify({
            'error': 'Audio processing failed',
            'details': str(e)
        }), 500


@app.route('/api/models/preload', methods=['POST'])
def preload_models():
    """
    Preload both models into memory
    Useful for reducing first-request latency
    """
    try:
        load_transcription_model()
        load_summarization_model()
        
        return jsonify({
            'success': True,
            'message': 'All models preloaded successfully'
        }), 200
    
    except Exception as e:
        return jsonify({
            'error': 'Failed to preload models',
            'details': str(e)
        }), 500


if __name__ == '__main__':
    print("=" * 60)
    print("Audio Transcription & Summarization Backend")
    print("=" * 60)
    print(f"Server starting on http://{config.FLASK_HOST}:{config.FLASK_PORT}")
    print(f"Whisper Model: {config.WHISPER_MODEL}")
    print(f"Summarization Model: {config.SUMMARIZATION_MODEL}")
    print(f"Upload folder: {config.UPLOAD_FOLDER}")
    print(f"Max file size: {config.MAX_FILE_SIZE / (1024*1024):.0f} MB")
    print("=" * 60)
    print("\nNote: Models will be downloaded on first use if not cached.")
    print("This requires ~1.9GB and may take 3-5 minutes.\n")
    
    app.run(
        host=config.FLASK_HOST,
        port=config.FLASK_PORT,
        debug=config.DEBUG
    )
