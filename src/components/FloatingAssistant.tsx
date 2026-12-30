import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  Pause,
  Play,
  Square,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Lang, User } from '../types';

const ALL_CROPS: Array<{ value: string; en: string; hi: string }> = [
  // Vegetables
  { value: 'Tomato', en: 'Tomato', hi: 'टमाटर' },
  { value: 'Potato', en: 'Potato', hi: 'आलू' },
  { value: 'Onion', en: 'Onion', hi: 'प्याज' },
  { value: 'Cauliflower', en: 'Cauliflower', hi: 'फूलगोभी' },
  { value: 'Cabbage', en: 'Cabbage', hi: 'पत्तागोभी' },
  { value: 'Peas', en: 'Peas', hi: 'हरी मटर' },
  { value: 'Brinjal', en: 'Brinjal', hi: 'बैंगन' },
  { value: 'Bhindi', en: 'Bhindi (Lady Finger)', hi: 'भिंडी' },
  { value: 'Green Chilli', en: 'Green Chilli', hi: 'हरी मिर्च' },
  { value: 'Capsicum', en: 'Capsicum', hi: 'शिमला मिर्च' },
  { value: 'Bottle Gourd', en: 'Bottle Gourd', hi: 'लौकी' },
  { value: 'Bitter Gourd', en: 'Bitter Gourd', hi: 'करेला' },
  { value: 'Ridge Gourd', en: 'Ridge Gourd', hi: 'तोरई / नेनुआ' },
  { value: 'Pointed Gourd', en: 'Pointed Gourd (Parwal)', hi: 'परवल' },
  { value: 'Cucumber', en: 'Cucumber', hi: 'खीरा' },
  { value: 'Pumpkin', en: 'Pumpkin', hi: 'कद्दू' },
  { value: 'Carrot', en: 'Carrot', hi: 'गाजर' },
  { value: 'Radish', en: 'Radish', hi: 'मूली' },
  { value: 'Spinach', en: 'Spinach', hi: 'पालक' },
  { value: 'Beetroot', en: 'Beetroot', hi: 'चुकंदर' },
  { value: 'Coriander', en: 'Coriander', hi: 'धनिया' },
  { value: 'Garlic', en: 'Garlic', hi: 'लहसुन' },
  { value: 'Ginger', en: 'Ginger', hi: 'अदरक' },
  { value: 'Sweet Potato', en: 'Sweet Potato', hi: 'शकरकंद' },
  // Cereals & Grains
  { value: 'Wheat', en: 'Wheat', hi: 'गेहूं' },
  { value: 'Paddy', en: 'Paddy (Rice)', hi: 'धान (चावल)' },
  { value: 'Maize', en: 'Maize (Corn)', hi: 'मक्का' },
  { value: 'Barley', en: 'Barley', hi: 'जौ' },
  { value: 'Bajra', en: 'Bajra (Pearl Millet)', hi: 'बाजरा' },
  { value: 'Jowar', en: 'Jowar (Sorghum)', hi: 'ज्वार' },
  { value: 'Ragi', en: 'Ragi (Finger Millet)', hi: 'रागी' },
  // Pulses
  { value: 'Gram (Chana)', en: 'Gram (Chana)', hi: 'चना' },
  { value: 'Arhar (Tur)', en: 'Arhar (Tur Dal)', hi: 'अरहर / तुअर दाल' },
  { value: 'Moong', en: 'Green Gram (Moong)', hi: 'मूंग' },
  { value: 'Urad', en: 'Black Gram (Urad)', hi: 'उड़द' },
  { value: 'Masoor', en: 'Lentil (Masoor)', hi: 'मसूर' },
  // Oilseeds
  { value: 'Mustard', en: 'Mustard', hi: 'सरसों' },
  { value: 'Soyabean', en: 'Soyabean', hi: 'सोयाबीन' },
  { value: 'Groundnut', en: 'Groundnut', hi: 'मूंगफली' },
  { value: 'Sunflower', en: 'Sunflower', hi: 'सूरजमुखी' },
  { value: 'Sesame', en: 'Sesame (Til)', hi: 'तिल' },
  { value: 'Linseed', en: 'Linseed (Alsi)', hi: 'अलसी' },
  // Cash & Spice Crops
  { value: 'Sugarcane', en: 'Sugarcane', hi: 'गन्ना' },
  { value: 'Cotton', en: 'Cotton', hi: 'कपास' },
  { value: 'Jute', en: 'Jute', hi: 'जूट / पटसन' },
  { value: 'Turmeric', en: 'Turmeric', hi: 'हल्दी' },
  { value: 'Cumin', en: 'Cumin', hi: 'जीरा' },
  { value: 'Fenugreek', en: 'Fenugreek (Methi)', hi: 'मेथी' },
  { value: 'Makhana', en: 'Makhana (Fox Nut)', hi: 'मखाना' },
  // Fruits
  { value: 'Banana', en: 'Banana', hi: 'केला' },
  { value: 'Mango', en: 'Mango', hi: 'आम' },
  { value: 'Litchi', en: 'Litchi', hi: 'लीची' },
  { value: 'Guava', en: 'Guava', hi: 'अमरूद' },
  { value: 'Papaya', en: 'Papaya', hi: 'पपीता' },
  { value: 'Pomegranate', en: 'Pomegranate', hi: 'अनार' },
  { value: 'Apple', en: 'Apple', hi: 'सेब' },
  { value: 'Grapes', en: 'Grapes', hi: 'अंगूर' },
  { value: 'Orange', en: 'Orange', hi: 'संतरा' },
  { value: 'Lemon', en: 'Lemon', hi: 'नींबू' },
  { value: 'Watermelon', en: 'Watermelon', hi: 'तरबूज' },
  { value: 'Muskmelon', en: 'Muskmelon', hi: 'खरबूजा' },
];

const SUGGESTED_HI = [
  'मेरी टमाटर की फसल में पत्तियां पीली हो रही हैं।',
  'आज सिंचाई करनी चाहिए?',
  'टमाटर का बाजार भाव क्या है?',
  'बिहार में कृषि की कौन-कौन सी सरकारी योजना है?',
  'बारिश होने वाली है, मुझे क्या करना चाहिए?',
];

const SUGGESTED_EN = [
  'What is today’s tomato mandi price in Nalanda & Patna?',
  'Which Bihar government subsidies apply to tractors or tools?',
  'Should I spray pesticide if rain is forecast tomorrow?',
  'How do I find nearby cold storage in Bihar?',
];

export function FloatingAssistant({
  user,
  lang,
  openExternal,
  onOpenChange,
}: {
  user: User | null;
  lang: Lang;
  openExternal?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = openExternal !== undefined ? openExternal : internalOpen;
  const setOpen = (v: boolean) => {
    setInternalOpen(v);
    onOpenChange?.(v);
  };

  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [input, setInput] = useState('');
  const [cropContext, setCropContext] = useState('All');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const endRef = useRef<HTMLDivElement>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechSeqRef = useRef(0);

  const cropOptions = useMemo(() => {
    const map = new Map<string, { value: string; label: string }>();
    for (const c of ALL_CROPS) {
      map.set(c.value.toLowerCase(), {
        value: c.value,
        label: lang === 'hi' ? `${c.hi} / ${c.en}` : `${c.en} / ${c.hi}`,
      });
    }
    if (user?.crop_interests) {
      for (const raw of user.crop_interests.split(',')) {
        const clean = raw.trim();
        if (clean && !map.has(clean.toLowerCase())) {
          map.set(clean.toLowerCase(), { value: clean, label: clean });
        }
      }
    }
    return Array.from(map.values());
  }, [lang, user?.crop_interests]);

  const stopSpeech = () => {
    speechSeqRef.current += 1;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setSpeakingIdx(null);
    setSpeechStatus('idle');
  };

  useEffect(() => {
    if (!isOpen) {
      stopSpeech();
    }
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && user) {
      apiFetch<{ messages: Array<{ role: 'user' | 'assistant'; content: string }> }>('/api/v1/ai/chat/history')
        .then((res) => setMessages(res.messages))
        .catch(() => {});
    }
  }, [isOpen, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || !user || sending) return;
    setError('');
    setInput('');
    const currentImg = imagePreview;
    setImagePreview(null);
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);
    try {
      const res = await apiFetch<{ reply: string }>('/api/v1/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          language: lang,
          crop_context: cropContext,
          image_data_url: currentImg || undefined,
        }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(lang === 'hi' ? 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है।' : 'Voice input is not supported in this browser.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const toggleSpeakText = (index: number, rawText: string) => {
    if (!('speechSynthesis' in window)) {
      setError(
        lang === 'hi'
          ? 'इस ब्राउज़र में सुनने की सुविधा उपलब्ध नहीं है।'
          : 'Audio playback is not supported in this browser.'
      );
      return;
    }

    // Same message: toggle pause / resume
    if (speakingIdx === index && speechStatus === 'playing') {
      window.speechSynthesis.pause();
      setSpeechStatus('paused');
      return;
    }
    if (speakingIdx === index && speechStatus === 'paused') {
      window.speechSynthesis.resume();
      setSpeechStatus('playing');
      return;
    }

    // Start new message playback
    const seq = ++speechSeqRef.current;
    window.speechSynthesis.cancel();

    const cleanedText = rawText
      .replace(/[*_`#>]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanedText) return;

    const targetLang = /[\u0900-\u097F]/.test(cleanedText) ? 'hi-IN' : 'en-IN';
    const utter = new SpeechSynthesisUtterance(cleanedText);
    utter.lang = targetLang;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.slice(0, 2)));
    if (matchedVoice) {
      utter.voice = matchedVoice;
    }

    utter.onstart = () => {
      if (speechSeqRef.current !== seq) return;
      setSpeakingIdx(index);
      setSpeechStatus('playing');
    };
    utter.onpause = () => {
      if (speechSeqRef.current !== seq) return;
      setSpeechStatus('paused');
    };
    utter.onresume = () => {
      if (speechSeqRef.current !== seq) return;
      setSpeechStatus('playing');
    };
    utter.onend = () => {
      if (speechSeqRef.current !== seq) return;
      utteranceRef.current = null;
      setSpeakingIdx(null);
      setSpeechStatus('idle');
    };
    utter.onerror = () => {
      if (speechSeqRef.current !== seq) return;
      utteranceRef.current = null;
      setSpeakingIdx(null);
      setSpeechStatus('idle');
    };

    utteranceRef.current = utter;
    setSpeakingIdx(index);
    setSpeechStatus('playing');
    window.speechSynthesis.speak(utter);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Image must be under 4.5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImagePreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const clearHistory = async () => {
    if (!user) return;
    stopSpeech();
    await apiFetch('/api/v1/ai/chat/history', { method: 'DELETE' });
    setMessages([]);
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Kisan Assistant"
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#14532D] text-white shadow-lg hover:bg-[#0F3F22] transition-transform active:scale-95"
        >
          <MessageSquare className="w-5 h-5 text-[#EAB308]" />
          <span className="text-sm font-semibold whitespace-nowrap">
            {lang === 'hi' ? 'AI किसान सहायक' : 'AI Kisan'}
          </span>
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[82vh] bg-white border border-[#DCE3D8] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#14532D] text-white flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm font-bold">
                {lang === 'hi' ? 'AI किसान सहायक' : 'AI Kisan Assistant'}
              </div>
              <div className="text-[11px] text-emerald-100">
                {lang === 'hi' ? 'हिंदी · English · Hinglish' : 'Hindi · English · Hinglish'}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {user && messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearHistory}
                  title="Clear chat history"
                  className="p-2 rounded-lg hover:bg-white/10 text-emerald-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Assistant"
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!user ? (
            <div className="flex-1 p-5 flex flex-col items-center justify-center text-center">
              <p className="text-sm text-[#18221B] font-medium mb-2">
                {lang === 'hi'
                  ? 'AI किसान सहायक से बात करने के लिए कृपया लॉगिन करें।'
                  : 'Please sign in to chat with the AI Kisan Assistant and save your history.'}
              </p>
              <p className="text-xs text-[#4B594F]">
                {lang === 'hi'
                  ? 'ऊपर दिए गए "लॉगिन" बटन से 1-क्लिक डेमो या OTP से जुड़ें।'
                  : 'Use the Sign In button to connect via Quick Access or Mobile OTP.'}
              </p>
            </div>
          ) : (
            <>
              <div className="px-3 py-2 bg-[#F2F5F0] border-b border-[#DCE3D8] flex items-center justify-between gap-2 text-xs">
                <span className="text-[#4B594F] font-medium whitespace-nowrap">
                  {lang === 'hi' ? 'फसल संदर्भ:' : 'Crop context:'}
                </span>
                <select
                  aria-label={lang === 'hi' ? 'फसल चुनें' : 'Select Crop'}
                  value={cropContext}
                  onChange={(e) => setCropContext(e.target.value)}
                  className="bg-white border border-[#DCE3D8] rounded-md px-2 py-1 text-xs text-[#18221B] max-w-[230px] outline-none focus:border-[#14532D]"
                >
                  <option value="All">
                    {lang === 'hi' ? 'सभी फसलें (All Crops)' : 'All Crops / सभी फसलें'}
                  </option>
                  {cropOptions.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAFBF8]">
                {messages.length === 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-[#4B594F]">
                      {lang === 'hi'
                        ? 'नमस्ते! खेती, मौसम, मंडी भाव या सरकारी योजनाओं से जुड़ा कोई भी प्रश्न पूछें:'
                        : 'Namaste! Ask any question about crops, weather, mandi prices, or Bihar schemes:'}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {(lang === 'hi' ? SUGGESTED_HI : SUGGESTED_EN).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendMessage(q)}
                          className="text-left text-xs p-2.5 rounded-xl bg-white border border-[#DCE3D8] hover:border-[#14532D] text-[#18221B] transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'bg-[#14532D] text-white'
                          : 'bg-white border border-[#DCE3D8] text-[#18221B]'
                      }`}
                    >
                      <div>{m.content}</div>
                      {m.role === 'assistant' && (() => {
                        const isThisPlaying = speakingIdx === i && speechStatus === 'playing';
                        const isThisPaused = speakingIdx === i && speechStatus === 'paused';
                        return (
                          <div className="mt-2 flex items-center gap-2.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => toggleSpeakText(i, m.content)}
                              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-[#F2F5F0] border border-[#DCE3D8] hover:border-[#14532D] text-[#14532D] font-medium transition-colors"
                            >
                              {isThisPlaying ? (
                                <>
                                  <Pause className="w-3 h-3" />
                                  {lang === 'hi' ? 'रोकें (Pause)' : 'Pause'}
                                </>
                              ) : isThisPaused ? (
                                <>
                                  <Play className="w-3 h-3" />
                                  {lang === 'hi' ? 'फिर से सुनें (Resume)' : 'Resume'}
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  {lang === 'hi' ? 'सुनें' : 'Listen'}
                                </>
                              )}
                            </button>
                            {(isThisPlaying || isThisPaused) && (
                              <button
                                type="button"
                                onClick={stopSpeech}
                                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 font-medium transition-colors"
                              >
                                <Square className="w-2.5 h-2.5 fill-current" />
                                {lang === 'hi' ? 'बंद करें' : 'Stop'}
                              </button>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="text-xs text-[#4B594F] italic px-2">
                    {lang === 'hi' ? 'AI किसान सहायक सोच रहा है...' : 'AI Kisan Assistant is thinking...'}
                  </div>
                )}
                {error && <div className="text-xs text-red-700 bg-red-50 p-2 rounded-lg">{error}</div>}
                <div ref={endRef} />
              </div>

              <div className="px-3 py-1.5 bg-[#FFFBEB] border-t border-[#FDE68A] text-[10px] text-[#92400E]">
                {lang === 'hi'
                  ? 'AI सलाह केवल मार्गदर्शन है — गंभीर फसल रोग में KVK विशेषज्ञ से मिलें।'
                  : 'AI guidance is advisory only — consult KVK experts for severe crop issues.'}
              </div>

              {imagePreview && (
                <div className="px-3 py-1.5 bg-white border-t border-[#E6ECE2] flex items-center justify-between text-xs">
                  <span className="text-[#14532D] font-medium">Photo attached</span>
                  <button type="button" onClick={() => setImagePreview(null)} className="text-red-600">
                    Remove
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="p-2.5 bg-white border-t border-[#DCE3D8] flex items-center gap-1.5"
              >
                <label className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#F2F5F0] text-[#4B594F] cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  aria-label="Voice input"
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl ${
                    listening ? 'bg-red-100 text-red-700' : 'hover:bg-[#F2F5F0] text-[#4B594F]'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={lang === 'hi' ? 'अपना सवाल लिखें...' : 'Ask in Hindi or English...'}
                  className="flex-1 min-w-0 px-3 py-2 text-xs border border-[#DCE3D8] rounded-xl outline-none focus:border-[#14532D]"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#14532D] text-white disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
