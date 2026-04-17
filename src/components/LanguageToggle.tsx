import React from 'react';
import { RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { Language } from '../types';

interface Props {
  from: Language;
  to: Language;
  onSwap: () => void;
}

export default function LanguageToggle({ from, to, onSwap }: Props) {
  return (
    <div className="flex items-center justify-between px-6 mb-6">
      <div className="flex-1 bg-white p-4 rounded-2xl text-center shadow-sm border border-gray-100">
        <span className="text-[10px] font-bold text-gray-400 uppercase block mb-1">From</span>
        <div className="flex items-center justify-center gap-2">
          <span className="text-2xl">{from === 'en' ? '🇬🇧' : '🇬🇭'}</span>
          <span className="font-bold text-secondary text-lg">
            {from === 'en' ? 'English' : 'Twi'}
          </span>
        </div>
      </div>
      
      <motion.button
        whileHover={{ rotate: 180 }}
        whileTap={{ scale: 0.9 }}
        onClick={onSwap}
        className="px-4 text-primary"
      >
        <RefreshCw className="w-6 h-6 stroke-[3px]" />
      </motion.button>
      
      <div className="flex-1 bg-white p-4 rounded-2xl text-center shadow-sm border border-gray-100">
        <span className="text-[10px] font-bold text-gray-400 uppercase block mb-1">To</span>
        <div className="flex items-center justify-center gap-2">
          <span className="text-2xl">{to === 'en' ? '🇬🇧' : '🇬🇭'}</span>
          <span className="font-bold text-secondary text-lg">
            {to === 'en' ? 'English' : 'Twi'}
          </span>
        </div>
      </div>
    </div>
  );
}
