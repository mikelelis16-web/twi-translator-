import { GoogleGenAI, Modality } from "@google/genai";
import { Language } from "../types";

// Initialize AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Transcribe audio using Gemini 1.5/2.0
 */
export async function transcribeAudio(base64Audio: string, mimeType: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: base64Audio,
              mimeType: mimeType,
            },
          },
          {
            text: `Transcribe this audio precisely. The audio likely contains Ghanaian English or Twi (Asante, Akuapem, or Fante variations). 
            If it's in Twi, write it in standard Twi orthography if possible. 
            If it's in English, preserve the natural Ghanaian accent and phrasing. 
            Detect the language automatically. Return only the transcription text.`,
          },
        ],
      },
    ],
  });

  return response.text || "";
}

/**
 * Translate text between Twi and English
 */
export async function translateText(text: string, from: Language, to: Language): Promise<string> {
  const targetName = to === 'en' ? 'English (natural Ghanaian style)' : 'Twi (Asante/Akan)';
  const sourceName = from === 'en' ? 'English' : 'Twi';

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Translate the following ${sourceName} text to ${targetName}. 
    Maintain the contextual meaning and natural flow. Avoid overly formal language.
    Text: "${text}"`,
  });

  return response.text || "";
}

/**
 * Convert text to speech using Gemini TTS
 */
export async function textToSpeech(text: string, voice: 'Kore' | 'Zephyr' | 'Puck' = 'Kore'): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-tts-preview",
    contents: [{ parts: [{ text: `Say this: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
}
