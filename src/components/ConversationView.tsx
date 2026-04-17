import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Volume2, Mic } from 'lucide-react';
import AudioRecorder from './AudioRecorder';
import { translateText, textToSpeech } from '../lib/gemini';
import { Language, Translation } from '../types';

interface Props {
  onBack: () => void;
}

export default function ConversationView({ onBack }: Props) {
  const [messages, setMessages] = useState<Translation[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleTranscription = async (text: string, from: Language) => {
    if (!text) return;
    
    setIsProcessing(true);
    const to: Language = from === 'en' ? 'tw' : 'en';
    
    try {
      const translated = await translateText(text, from, to);
      const newMsg: Translation = {
        id: crypto.randomUUID(),
        originalText: text,
        translatedText: translated,
        from,
        to,
        timestamp: Date.now(),
      };
      
      setMessages(prev => [newMsg, ...prev]);
      
      // Auto-speak
      const base64Audio = await textToSpeech(translated);
      if (base64Audio) {
        new Audio(`data:audio/mp3;base64,${base64Audio}`).play();
      }
    } catch (err) {
      console.error("Conversation translation error:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-bg-light z-50 flex flex-col overflow-hidden sm:rounded-[40px]">
      {/* Top Half (Person A) - English Speaker usually */}
      <div className="flex-1 rotate-180 flex flex-col border-b border-gray-100">
        <ConversationHalf 
          lang="en"
          label="English Speaker"
          active={!isProcessing}
          onTranscribe={(text) => handleTranscription(text, 'en')}
          lastMessage={messages.find(m => m.from === 'en')}
          incomingMessage={messages.find(m => m.to === 'en')}
        />
      </div>

      {/* Center Divider/Toolbar */}
      <div className="h-14 bg-secondary flex items-center justify-between px-6 z-20 shadow-lg">
        <button onClick={onBack} className="text-white text-[10px] font-bold uppercase tracking-widest px-4 py-2 border border-white/20 rounded-xl hover:bg-white/10 transition-colors">
          Exit Mode
        </button>
        <div className="text-flag-yellow flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          <span className="text-[10px] font-bold uppercase tracking-widest">Conversation</span>
        </div>
        <div className="w-20" />
      </div>

      {/* Bottom Half (Person B) - Twi Speaker usually */}
      <div className="flex-1 flex flex-col">
        <ConversationHalf 
          lang="tw"
          label="Twi Speaker"
          active={!isProcessing}
          onTranscribe={(text) => handleTranscription(text, 'tw')}
          lastMessage={messages.find(m => m.from === 'tw')}
          incomingMessage={messages.find(m => m.to === 'tw')}
        />
      </div>
    </div>
  );
}

interface HalfProps {
  lang: Language;
  label: string;
  active: boolean;
  onTranscribe: (text: string) => void;
  lastMessage?: Translation;
  incomingMessage?: Translation;
}

function ConversationHalf({ lang, label, active, onTranscribe, lastMessage, incomingMessage }: HalfProps) {
  const handleSpeak = async (text: string) => {
    const base64Audio = await textToSpeech(text);
    if (base64Audio) {
      new Audio(`data:audio/mp3;base64,${base64Audio}`).play();
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 items-center relative overflow-hidden">
      <div className="mb-4 text-center">
        <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-gray-400 block mb-1">{label}</span>
        <span className="text-4xl">{lang === 'en' ? '🇬🇧' : '🇬🇭'}</span>
      </div>

      <div className="flex-1 w-full max-w-xs flex flex-col justify-center gap-6">
        <AnimatePresence mode="wait">
          {incomingMessage ? (
            <motion.div
              key={incomingMessage.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-secondary text-white p-6 rounded-[2.5rem] rounded-bl-none shadow-xl border border-white/5"
            >
              <p className="text-[10px] font-bold text-flag-yellow uppercase tracking-widest mb-2">Translation</p>
              <p className="text-xl font-bold leading-tight mb-4">{incomingMessage.translatedText}</p>
              <button 
                onClick={() => handleSpeak(incomingMessage.translatedText)}
                className="bg-white/10 p-3 rounded-full hover:bg-white/20 transition-colors"
              >
                <Volume2 className="w-5 h-5 text-flag-yellow" />
              </button>
            </motion.div>
          ) : (
            <div className="text-center text-text-muted/40 italic py-10">
              <p className="text-sm font-medium">Waiting for partner...</p>
            </div>
          )}
        </AnimatePresence>

        {lastMessage && (
          <div className="px-5 py-2.5 bg-white/60 rounded-full inline-self-center text-center shadow-sm border border-gray-100/50 backdrop-blur-sm">
            <p className="text-[8px] text-text-muted font-bold uppercase tracking-wider">You said</p>
            <p className="text-xs text-secondary font-medium truncate max-w-[220px] italic">"{lastMessage.originalText}"</p>
          </div>
        )}
      </div>

      <div className="mt-auto pt-6">
        <AudioRecorder 
          onTranscription={onTranscribe} 
          label="" 
          className="scale-90"
        />
      </div>

      {/* Large background initial */}
      <span className="absolute -right-4 top-1/2 -translate-y-1/2 text-[120px] font-black text-gray-100/50 -z-10 select-none">
        {lang === 'en' ? 'EN' : 'TW'}
      </span>
    </div>
  );
}
