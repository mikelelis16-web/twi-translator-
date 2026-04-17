import React, { useState, useEffect } from 'react';
import { Volume2, History, MessageSquare, Mic2, X, Trash2, ArrowRight, BookOpen, HeartPulse, Briefcase, MapPin, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AudioRecorder from './components/AudioRecorder';
import LanguageToggle from './components/LanguageToggle';
import ConversationView from './components/ConversationView';
import FileTranslator from './components/FileTranslator';
import { translateText, textToSpeech } from './lib/gemini';
import { Language, Translation } from './types';

const COMMON_PHRASES = [
  { en: "Where is the nearest hospital?", tw: "Ɛhe na ayaresabea a ɛbɛn yi wɔ?", category: "Health", icon: <HeartPulse className="w-4 h-4" /> },
  { en: "How much is this?", tw: "Wei boɔ yɛ sɛn?", category: "Business", icon: <Briefcase className="w-4 h-4" /> },
  { en: "Turn left at the junction.", tw: "Fa wo nkyɛm bɛnkum wɔ nkwanta no so.", category: "Directions", icon: <MapPin className="w-4 h-4" /> },
  { en: "Welcome to Ghana!", tw: "Akwaaba kɔ Ghana!", category: "Social", icon: <MessageSquare className="w-4 h-4" /> },
];

export default function App() {
  const [mode, setMode] = useState<'translate' | 'conversation' | 'file'>('translate');
  const [fromLang, setFromLang] = useState<Language>('tw');
  const [toLang, setToLang] = useState<Language>('en');
  const [currentTranslation, setCurrentTranslation] = useState<Translation | null>(null);
  const [history, setHistory] = useState<Translation[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showPhrases, setShowPhrases] = useState(false);

  // Load history from local storage
  useEffect(() => {
    const saved = localStorage.getItem('akwaaba_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save history to local storage
  useEffect(() => {
    localStorage.setItem('akwaaba_history', JSON.stringify(history.slice(0, 50)));
  }, [history]);

  const handleTranscription = async (text: string) => {
    if (!text) return;
    
    setIsTranslating(true);
    try {
      const translated = await translateText(text, fromLang, toLang);
      
      const newTranslation: Translation = {
        id: crypto.randomUUID(),
        originalText: text,
        translatedText: translated,
        from: fromLang,
        to: toLang,
        timestamp: Date.now(),
      };

      setCurrentTranslation(newTranslation);
      setHistory(prev => [newTranslation, ...prev]);
      
      // Auto play TTS for the translation
      handleSpeak(translated);
    } catch (err) {
      console.error("Translation failed:", err);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSpeak = async (text: string) => {
    try {
      const base64Audio = await textToSpeech(text);
      if (base64Audio) {
        const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
        audio.play();
      }
    } catch (err) {
      console.error("TTS failed:", err);
    }
  };

  const swapLanguages = () => {
    setFromLang(toLang);
    setToLang(fromLang);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('akwaaba_history');
  };

  return (
    <div className="min-h-screen bg-gray-200 flex items-center justify-center p-0 sm:p-4 font-sans text-text-dark">
      <div className="w-full max-w-[420px] h-full sm:h-[840px] bg-bg-light sm:rounded-[40px] shadow-2xl overflow-hidden relative border-0 sm:border-[12px] border-text-dark flex flex-col">
        
        {/* Notch simulation */}
        <div className="hidden sm:block absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-text-dark rounded-b-2xl z-50"></div>

        {/* Header */}
        <header className="pt-10 px-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-flag-red via-flag-yellow to-flag-green flex-shrink-0" />
            <h1 className="text-xl font-extrabold text-secondary tracking-tight">Akwaaba</h1>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setMode('file')}
              className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary/20 transition-colors"
              title="Upload Audio File"
            >
              <Upload className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 bg-gray-200/50 px-3 py-1.5 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Offline Ready</span>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-6 hide-scrollbar flex flex-col gap-6">
          <LanguageToggle from={fromLang} to={toLang} onSwap={swapLanguages} />

          {/* Translation Area */}
          <div className="flex-1 flex flex-col gap-4">
            <AnimatePresence mode="wait">
              {currentTranslation ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`translation-bubble ${currentTranslation.from === 'tw' ? 'bubble-twi' : 'bubble-eng'}`}
                >
                  <p className="text-xs text-text-muted mb-1 italic">"{currentTranslation.originalText}"</p>
                  <p className="text-xl font-bold leading-tight pr-10">{currentTranslation.translatedText}</p>
                  <button 
                    onClick={() => handleSpeak(currentTranslation.translatedText)}
                    className="absolute right-4 bottom-4 w-10 h-10 bg-bg-light rounded-full flex items-center justify-center text-primary shadow-sm active:scale-95 transition-transform"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </motion.div>
              ) : (
                <div className="translation-bubble bubble-twi opacity-50 italic">
                  <p className="text-text-muted">Speak something to translate...</p>
                </div>
              )}
            </AnimatePresence>

            {/* Quick Phrases Toggle */}
            <button 
              onClick={() => setShowPhrases(!showPhrases)}
              className="flex items-center gap-2 text-xs font-bold text-secondary uppercase tracking-widest px-4 py-2 bg-white/50 rounded-full w-fit mx-auto border border-gray-100"
            >
              <BookOpen className="w-4 h-4" /> Essential Phrases
            </button>

            <AnimatePresence>
              {showPhrases && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3"
                >
                  {COMMON_PHRASES.map((phrase, i) => (
                    <div 
                      key={i} 
                      className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm cursor-pointer hover:border-primary/30 transition-colors"
                      onClick={() => {
                        handleTranscription(phrase.en);
                        setShowPhrases(false);
                      }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold text-primary opacity-60 flex items-center gap-1 uppercase">
                          {phrase.icon} {phrase.category}
                        </span>
                      </div>
                      <p className="font-bold text-sm text-secondary">{phrase.en}</p>
                      <p className="text-xs text-text-muted">{phrase.tw}</p>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Bottom Controls */}
        <div className="bg-white pt-8 pb-10 px-6 rounded-t-[32px] shadow-[0_-10px_25px_rgba(0,0,0,0.05)] border-t border-gray-100 flex flex-col items-center gap-6 relative z-10">
          {isTranslating && (
            <div className="absolute top-0 -translate-y-full px-4 py-2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-t-xl animate-bounce">
              Thinking...
            </div>
          )}

          <AudioRecorder 
            onTranscription={handleTranscription}
            label={isTranslating ? "" : "Tap to Speak"}
          />

          {/* Action Row */}
          <div className="flex w-full justify-around items-end pt-4">
            <button 
              onClick={() => setMode('translate')}
              className={`flex flex-col items-center gap-1.5 ${mode === 'translate' ? 'text-secondary' : 'text-text-muted'}`}
            >
              <div className={`p-2 rounded-xl transition-colors ${mode === 'translate' ? 'bg-blue-50' : ''}`}>
                <Mic2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider">Voice</span>
            </button>

            <button 
              onClick={() => setShowHistory(true)}
              className="flex flex-col items-center gap-1.5 text-text-muted"
            >
              <div className="p-2 rounded-xl hover:bg-gray-50 transition-colors">
                <History className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider">History</span>
            </button>

            <button 
              onClick={() => setMode('conversation')}
              className={`flex flex-col items-center gap-1.5 ${mode === 'conversation' ? 'text-secondary' : 'text-text-muted'}`}
            >
              <div className={`p-2 rounded-xl transition-colors ${mode === 'conversation' ? 'bg-blue-50' : ''}`}>
                <MessageSquare className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider">Chat</span>
            </button>
          </div>
        </div>

        {/* Overlays */}
        {mode === 'conversation' && <ConversationView onBack={() => setMode('translate')} />}
        {mode === 'file' && (
          <FileTranslator 
            onBack={() => setMode('translate')} 
            onComplete={(t) => {
              setHistory(prev => [t, ...prev]);
              setCurrentTranslation(t);
            }} 
          />
        )}
        
        {/* History Drawer */}
        <AnimatePresence>
          {showHistory && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowHistory(false)}
                className="absolute inset-0 bg-black/40 z-50 backdrop-blur-sm sm:rounded-[40px]"
              />
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                className="absolute right-0 top-0 bottom-0 w-full max-w-[320px] bg-white z-[60] shadow-2xl p-6 flex flex-col"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-bold text-secondary">History</h2>
                  <button onClick={() => setShowHistory(false)} className="p-2 text-text-muted">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 hide-scrollbar">
                  {history.length > 0 ? (
                    history.map(item => (
                      <div 
                        key={item.id} 
                        onClick={() => { setCurrentTranslation(item); setShowHistory(false); }}
                        className="p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-primary/20 transition-colors cursor-pointer group"
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[8px] font-bold uppercase tracking-widest text-text-muted opacity-50">
                            {item.from} → {item.to} • {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted line-clamp-1 italic mb-1">"{item.originalText}"</p>
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-secondary">{item.translatedText}</p>
                          <Volume2 className="w-4 h-4 text-gray-300 group-hover:text-primary transition-colors" />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-text-muted opacity-30 text-center px-6">
                      <History className="w-12 h-12 mb-4" />
                      <p className="text-sm font-medium">No previous translations found.</p>
                    </div>
                  )}
                </div>

                {history.length > 0 && (
                  <button 
                    onClick={clearHistory}
                    className="mt-6 flex items-center justify-center gap-2 p-4 text-xs font-bold uppercase tracking-widest text-red-400 hover:text-red-500 transition-colors border-t border-gray-50 pt-6"
                  >
                    <Trash2 className="w-4 h-4" /> Clear All History
                  </button>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}


