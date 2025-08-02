'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AudioService } from '@/services/AudioService';
import { TranscriptionResult, ProcessingState, PerformanceMetrics, ChatMessage } from '@/types';
import { performanceMonitor } from '@/utils/performance';

export default function SpeechInterface() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [currentTranscription, setCurrentTranscription] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    isRecording: false,
    isTranscribing: false,
    isGeneratingResponse: false,
    isSynthesizing: false,
    isPlaying: false
  });
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics[]>([]);
  const [error, setError] = useState<string | null>(null);

  const audioServiceRef = useRef<AudioService | null>(null);
  const totalStartTimeRef = useRef<number>(0);

  useEffect(() => {
    // Initialize audio service
    audioServiceRef.current = new AudioService();
    
    // Set up event handlers
    audioServiceRef.current.onTranscriptionUpdate((result: TranscriptionResult) => {
      if (result.isFinal) {
        setTranscript(result.text);
        setCurrentTranscription('');
        handleFinalTranscription(result.text);
      } else {
        setCurrentTranscription(result.text);
      }
    });

    audioServiceRef.current.onStateChange((state: ProcessingState) => {
      setProcessingState(state);
      setIsRecording(state.isRecording);
    });

    audioServiceRef.current.onPerformanceUpdate((metrics: PerformanceMetrics) => {
      setPerformanceMetrics(prev => [...prev, metrics]);
    });

    return () => {
      audioServiceRef.current?.destroy();
    };
  }, []);

  const handleFinalTranscription = async (finalTranscript: string) => {
    if (!finalTranscript.trim()) return;

    totalStartTimeRef.current = performance.now();

    // Add user message
    const userMessage: ChatMessage = {
      role: 'user',
      content: finalTranscript,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMessage]);

    try {
      // Update state for LLM processing
      setProcessingState(prev => ({
        ...prev,
        isTranscribing: false,
        isGeneratingResponse: true
      }));

      // Get response from LLM
      const response = await audioServiceRef.current!.processWithLLM(finalTranscript);

      // Add assistant message
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, assistantMessage]);

      // Update state for TTS processing
      setProcessingState(prev => ({
        ...prev,
        isGeneratingResponse: false,
        isSynthesizing: true
      }));

      // Synthesize speech
      await audioServiceRef.current!.synthesizeSpeech(response);

      // Record total time and get final metrics
      const finalMetrics = performanceMonitor.endSession();
      setPerformanceMetrics(prev => [...prev, finalMetrics]);

    } catch (error) {
      console.error('Error processing conversation:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const startRecording = async () => {
    try {
      setError(null);
      setTranscript('');
      setCurrentTranscription('');
      await audioServiceRef.current!.startRecording();
    } catch (error) {
      console.error('Failed to start recording:', error);
      setError('Failed to start recording. Please check microphone permissions.');
    }
  };

  const stopRecording = () => {
    audioServiceRef.current?.stopRecording();
  };

  const getStatusText = () => {
    if (processingState.isRecording) return 'Recording...';
    if (processingState.isTranscribing) return 'Transcribing...';
    if (processingState.isGeneratingResponse) return 'Generating response...';
    if (processingState.isSynthesizing) return 'Synthesizing speech...';
    if (processingState.isPlaying) return 'Playing response...';
    return 'Ready to record';
  };

  const getStatusColor = () => {
    if (processingState.isRecording) return 'text-red-500';
    if (processingState.isTranscribing || processingState.isGeneratingResponse || processingState.isSynthesizing) return 'text-yellow-500';
    if (processingState.isPlaying) return 'text-green-500';
    return 'text-gray-500';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Coding Junior TTS
          </h1>
          <p className="text-gray-600">
            Local speech-to-text and AI-powered conversation
          </p>
        </div>

        {/* Status and Controls */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className={`w-3 h-3 rounded-full ${processingState.isRecording ? 'bg-red-500 animate-pulse' : processingState.isTranscribing || processingState.isGeneratingResponse || processingState.isSynthesizing ? 'bg-yellow-500' : processingState.isPlaying ? 'bg-green-500' : 'bg-gray-400'}`}></div>
              <span className={`font-medium ${getStatusColor()}`}>
                {getStatusText()}
              </span>
            </div>
            
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={processingState.isTranscribing || processingState.isGeneratingResponse || processingState.isSynthesizing || processingState.isPlaying}
              className={`px-6 py-3 rounded-full font-medium transition-all duration-200 ${
                isRecording
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white disabled:bg-gray-300 disabled:cursor-not-allowed'
              }`}
            >
              {isRecording ? 'Stop Recording' : 'Start Recording'}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* Current Transcription */}
          {currentTranscription && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
              <p className="text-blue-800">
                <span className="font-medium">Live:</span> {currentTranscription}
              </p>
            </div>
          )}

          {/* Final Transcript */}
          {transcript && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <p className="text-green-800">
                <span className="font-medium">Final:</span> {transcript}
              </p>
            </div>
          )}
        </div>

        {/* Conversation History */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Conversation</h2>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Start recording to begin a conversation
              </p>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.role === 'user'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Performance Metrics */}
        {performanceMetrics.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Performance Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {performanceMetrics.slice(-4).map((metric, index) => (
                <div key={index} className="bg-gray-50 rounded-md p-3">
                  <p className="text-sm text-gray-600">Total Time</p>
                  <p className="text-lg font-semibold">
                    {metric.totalTime.toFixed(0)}ms
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(metric.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 