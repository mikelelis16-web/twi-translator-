import React, { useState, useRef } from 'react';
import { Upload, FileAudio, Loader2, ArrowRight, Save, Download, Play, Pause, Trash2, Edit2, Check, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { transcribeAudio, translateText, textToSpeech } from '../lib/gemini';
import { Language, Translation } from '../types';

interface Props {
  onComplete: (translation: Translation) => void;
  onBack: () => void;
}

type Step = 'upload' | 'transcribing' | 'review' | 'translating' | 'result';

export default function FileTranslator({ onComplete, onBack }: Props) {
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [transcription, setTranscription] = useState('');
  const [translation, setTranslation] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const fromLang: Language = 'tw'; 
  const toLang: Language = 'en';

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 20 * 1024 * 1024) {
        setError("File too large. Max 20MB allowed.");
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const processFile = async () => {
    if (!file) return;
    
    setStep('transcribing');
    setProgress(20);
    
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64Content = (reader.result as string).split(',')[1];
        
        try {
          const text = await transcribeAudio(base64Content, file.type);
          setTranscription(text);
          setProgress(60);
          setStep('review');
        } catch (err) {
          setError("Failed to transcribe audio. Please check file quality.");
          setStep('upload');
        }
      };
    } catch (err) {
      setError("Error reading file.");
      setStep('upload');
    }
  };

  const startTranslation = async () => {
    setStep('translating');
    setProgress(80);
    try {
      // For now we assume the source is Twi since that's the primary use case, 
      // but the transcription prompt also handles English.
      const translated = await translateText(transcription, 'tw', 'en');
      setTranslation(translated);
      setProgress(100);
      setStep('result');
    } catch (err) {
      setError("Translation failed.");
      setStep('review');
    }
  };

  const exportAsTxt = () => {
    const content = `Akwaaba Translate - Result\n\nOriginal (${file?.name}):\n${transcription}\n\nTranslation (English):\n${translation}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSpeak = async (text: string) => {
    try {
      const base64Audio = await textToSpeech(text);
      if (base64Audio) {
        new Audio(`data:audio/mp3;base64,${base64Audio}`).play();
      }
    } catch (err) {
      console.error("Playback failed");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute inset-0 bg-bg-light z-[70] flex flex-col sm:rounded-[40px] overflow-hidden"
    >
      {/* Header */}
      <div className="p-6 bg-secondary text-white flex items-center justify-between shadow-md">
        <button onClick={onBack} className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 border border-white/20 rounded-lg hover:bg-white/10">
          Back
        </button>
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-flag-yellow" />
          <h2 className="text-sm font-bold uppercase tracking-widest">Audio Translator</h2>
        </div>
        <div className="w-16" />
      </div>

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 hide-scrollbar text-text-dark">
        
        {/* Progress Bar */}
        {step !== 'upload' && (
          <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-primary"
            />
          </div>
        )}

        {/* Step Views */}
        <AnimatePresence mode="wait">
          {step === 'upload' && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex-1 flex flex-col justify-center items-center gap-6"
            >
              <div className="w-24 h-24 rounded-3xl bg-blue-50 border-2 border-dashed border-secondary/30 flex items-center justify-center text-secondary mb-4">
                <FileAudio className="w-12 h-12 opacity-40" />
              </div>
              
              <div className="text-center">
                <h3 className="text-lg font-bold text-secondary mb-1">Select Audio File</h3>
                <p className="text-xs text-text-muted px-10">Upload MP3, WAV, or M4A files for translation. Max 20MB.</p>
              </div>

              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="audio/*"
                className="hidden"
              />

              {file ? (
                <div className="w-full bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                      <FileAudio className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold truncate max-w-[150px]">{file.name}</p>
                      <p className="text-[10px] text-text-muted uppercase tracking-tight">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button onClick={() => setFile(null)} className="p-2 text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="px-8 py-4 bg-secondary text-white rounded-2xl font-bold uppercase tracking-widest shadow-xl hover:bg-secondary/90 transition-colors"
                >
                  Choose File
                </button>
              )}

              {file && (
                <button 
                  onClick={processFile}
                  className="w-full py-4 bg-primary text-white rounded-2xl font-bold uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 group"
                >
                  Start Transcription <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              )}

              {error && (
                <p className="text-xs text-red-500 font-bold bg-red-50 px-4 py-2 rounded-lg">{error}</p>
              )}
            </motion.div>
          )}

          {(step === 'transcribing' || step === 'translating') && (
            <motion.div 
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center gap-4 py-20"
            >
              <div className="relative">
                <div className="absolute inset-0 animate-ping bg-primary/20 rounded-full" />
                <div className="relative w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-lg">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-secondary">{step === 'transcribing' ? 'Transcribing...' : 'Translating...'}</h3>
                <p className="text-[10px] text-text-muted uppercase tracking-[0.2em] font-bold mt-1">Please wait a moment</p>
              </div>
            </motion.div>
          )}

          {step === 'review' && (
            <motion.div 
              key="review"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex-1 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-secondary uppercase tracking-widest">Review Transcription</h3>
                <button 
                  onClick={() => setIsEditing(!isEditing)}
                  className={`p-2 rounded-lg transition-colors ${isEditing ? 'bg-primary text-white' : 'text-text-muted hover:bg-gray-100'}`}
                >
                  {isEditing ? <Check className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex-1 relative">
                {isEditing ? (
                  <textarea 
                    value={transcription}
                    onChange={(e) => setTranscription(e.target.value)}
                    className="w-full h-full p-4 bg-white border border-primary/30 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 ring-primary/20"
                    placeholder="Edit transcription here..."
                  />
                ) : (
                  <div className="w-full min-h-[200px] p-5 bg-white rounded-2xl border border-gray-100 shadow-sm text-sm font-medium leading-relaxed">
                    {transcription}
                  </div>
                )}
              </div>

              <button 
                onClick={startTranslation}
                className="w-full py-4 bg-secondary text-white rounded-2xl font-bold uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 group"
              >
                Translate to English <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          )}

          {step === 'result' && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-1 flex flex-col gap-6"
            >
              <div className="space-y-4">
                <div className="translation-bubble bubble-twi">
                  <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2 opacity-50">Original Transcription</p>
                  <p className="text-sm font-medium leading-relaxed">{transcription}</p>
                </div>

                <div className="translation-bubble bubble-eng">
                  <p className="text-[10px] font-bold text-secondary uppercase tracking-wider mb-2 opacity-50">English Translation</p>
                  <p className="text-xl font-bold text-secondary leading-tight mb-4">{translation}</p>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleSpeak(translation)}
                      className="p-3 bg-secondary text-white rounded-full shadow-md active:scale-95 transition-transform"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-auto grid grid-cols-2 gap-4">
                <button 
                  onClick={exportAsTxt}
                  className="py-4 bg-white border border-gray-200 text-secondary rounded-2xl font-bold uppercase tracking-widest shadow-sm flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Export TXT
                </button>
                <button 
                  onClick={() => {
                    onComplete({
                      id: crypto.randomUUID(),
                      originalText: transcription,
                      translatedText: translation,
                      from: fromLang,
                      to: toLang,
                      timestamp: Date.now(),
                    });
                    onBack();
                  }}
                  className="py-4 bg-primary text-white rounded-2xl font-bold uppercase tracking-widest shadow-md flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Info */}
      {step === 'upload' && (
        <div className="p-6 bg-blue-50/50 border-t border-gray-100 text-center">
            <p className="text-[10px] font-bold text-secondary uppercase tracking-[0.2em] mb-1">Privacy Notice</p>
            <p className="text-[9px] text-text-muted">Files are processed securely and deleted after translation.</p>
        </div>
      )}
    </motion.div>
  );
}
