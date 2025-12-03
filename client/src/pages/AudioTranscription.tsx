import React, { useState } from 'react';
import { Mic, Loader2, AlertCircle, CheckCircle2, Brain } from 'lucide-react';
import AudioUploader from '@/components/AudioUploader';
import TranscriptionDisplay from '@/components/TranscriptionDisplay';
import SummaryDisplay from '@/components/SummaryDisplay';

const PYTHON_BACKEND_URL = import.meta.env.VITE_PYTHON_BACKEND_URL || 'http://localhost:5001';

interface ProcessingState {
    isProcessing: boolean;
    stage: 'idle' | 'uploading' | 'transcribing' | 'summarizing' | 'complete' | 'error';
    progress: number;
}

interface Results {
    transcript: string | null;
    summary: string | null;
    filename: string | null;
}

export default function AudioTranscription() {
    const [processingState, setProcessingState] = useState<ProcessingState>({
        isProcessing: false,
        stage: 'idle',
        progress: 0
    });

    const [results, setResults] = useState<Results>({
        transcript: null,
        summary: null,
        filename: null
    });

    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = async (file: File) => {
        setError(null);
        setResults({ transcript: null, summary: null, filename: null });

        setProcessingState({
            isProcessing: true,
            stage: 'uploading',
            progress: 10
        });

        try {
            // Create FormData for file upload
            const formData = new FormData();
            formData.append('audio', file);

            // Stage 1: Uploading
            setProcessingState(prev => ({ ...prev, stage: 'transcribing', progress: 30 }));

            // Call the combined endpoint for transcription + summarization
            const response = await fetch(`${PYTHON_BACKEND_URL}/api/process-audio`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to process audio');
            }

            // Stage 2: Processing
            setProcessingState(prev => ({ ...prev, stage: 'summarizing', progress: 70 }));

            const data = await response.json();

            // Stage 3: Complete
            setProcessingState({
                isProcessing: false,
                stage: 'complete',
                progress: 100
            });

            setResults({
                transcript: data.transcript,
                summary: data.summary,
                filename: data.filename
            });

        } catch (err) {
            console.error('Processing error:', err);
            setError(err instanceof Error ? err.message : 'An unexpected error occurred');
            setProcessingState({
                isProcessing: false,
                stage: 'error',
                progress: 0
            });
        }
    };

    const getStageText = () => {
        switch (processingState.stage) {
            case 'uploading':
                return 'Uploading audio file...';
            case 'transcribing':
                return 'Transcribing audio with AI...';
            case 'summarizing':
                return 'Generating AI summary...';
            case 'complete':
                return 'Processing complete!';
            case 'error':
                return 'Processing failed';
            default:
                return '';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
            <div className="max-w-5xl mx-auto space-y-8">
                {/* Header */}
                <div className="text-center space-y-4 py-8">
                    <div className="flex items-center justify-center gap-3">
                        <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
                            <Mic className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                            Audio Transcription & AI Summary
                        </h1>
                    </div>
                    <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                        Upload your audio files and get instant AI-powered transcriptions and intelligent summaries
                    </p>
                </div>

                {/* Upload Section */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
                    <AudioUploader
                        onFileSelect={handleFileSelect}
                        isUploading={processingState.isProcessing}
                    />
                </div>

                {/* Processing Status */}
                {processingState.isProcessing && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border border-blue-200 dark:border-blue-700">
                        <div className="flex items-center gap-4">
                            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                            <div className="flex-1 space-y-2">
                                <div className="flex items-center justify-between">
                                    <p className="font-medium text-gray-900 dark:text-gray-100">
                                        {getStageText()}
                                    </p>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">
                                        {processingState.progress}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full transition-all duration-500 ease-out rounded-full"
                                        style={{ width: `${processingState.progress}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <p className="text-sm text-blue-800 dark:text-blue-200 flex items-start gap-2">
                                <Brain className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                <span>
                                    {processingState.stage === 'transcribing' &&
                                        "Using OpenAI's Whisper model to convert speech to text with high accuracy..."
                                    }
                                    {processingState.stage === 'summarizing' &&
                                        "Analyzing transcript with Facebook's BART model to generate a concise summary..."
                                    }
                                    {processingState.stage === 'uploading' &&
                                        "Preparing your audio file for processing..."
                                    }
                                </span>
                            </p>
                        </div>
                    </div>
                )}

                {/* Success Message */}
                {processingState.stage === 'complete' && results.filename && (
                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-2xl p-6">
                        <div className="flex items-center gap-3">
                            <CheckCircle2 className="w-6 h-6 text-green-600" />
                            <div>
                                <p className="font-semibold text-green-900 dark:text-green-100">
                                    Processing Complete!
                                </p>
                                <p className="text-sm text-green-700 dark:text-green-300">
                                    Successfully processed: {results.filename}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-2xl p-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold text-red-900 dark:text-red-100">
                                    Processing Failed
                                </p>
                                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                                    {error}
                                </p>
                                <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                                    Make sure the Python backend is running on {PYTHON_BACKEND_URL}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Results Section */}
                {results.transcript && (
                    <div className="space-y-6">
                        {/* Transcription */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
                            <TranscriptionDisplay transcript={results.transcript} />
                        </div>

                        {/* Summary */}
                        {results.summary && results.summary !== "Text too short for summarization" && (
                            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-purple-200 dark:border-purple-700">
                                <SummaryDisplay summary={results.summary} />
                            </div>
                        )}
                    </div>
                )}

                {/* Info Section */}
                {!results.transcript && !processingState.isProcessing && (
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/10 dark:to-indigo-900/10 rounded-2xl p-8 border border-blue-200 dark:border-blue-800">
                        <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-gray-100">
                            How it works
                        </h3>
                        <div className="grid md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">
                                    1
                                </div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">Upload Audio</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Select or drag an audio file (MP3, WAV, M4A, etc.)
                                </p>
                            </div>
                            <div className="space-y-2">
                                <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold">
                                    2
                                </div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">AI Transcription</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Our AI converts speech to text with high accuracy
                                </p>
                            </div>
                            <div className="space-y-2">
                                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold">
                                    3
                                </div>
                                <h4 className="font-medium text-gray-900 dark:text-gray-100">Get Summary</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Receive an intelligent summary of the transcribed content
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
