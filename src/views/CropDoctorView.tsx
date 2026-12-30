import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, Download, AlertCircle, CheckCircle, PhoneCall, Stethoscope, X, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { t } from '../lib/i18n';
import type { CropDiagnosisRecord, CropDiagnosisReport, Lang } from '../types';

const CROPS = ['Tomato / टमाटर', 'Cauliflower / फूलगोभी', 'Potato / आलू', 'Peas / मटर', 'Wheat / गेहूं', 'Paddy / धान', 'Maize / मक्का', 'Onion / प्याज'];
const STAGES = ['Seedling / नर्सरी', 'Vegetative / वानस्पतिक बढ़वार', 'Flowering / फूल आना', 'Fruiting / फल लगना', 'Maturity / कटाई के करीब'];
const SYMPTOM_TAGS = [
  'Yellow leaves / पत्तियां पीली',
  'Brown or black spots / भूरे-काले धब्बे',
  'Wilting / पौधा मुरझाना',
  'Curling leaves / पत्तियां मुड़ना',
  'White powder / सफेद पाउडर',
  'Insect holes or pests / कीट या छेद',
  'Fruit rot / फल सड़ना',
];

export function CropDoctorView({ lang }: { lang: Lang }) {
  const [cropName, setCropName] = useState(CROPS[0]);
  const [growthStage, setGrowthStage] = useState(STAGES[3]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([SYMPTOM_TAGS[0]]);
  const [userNotes, setUserNotes] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [activeReport, setActiveReport] = useState<CropDiagnosisReport | null>(null);
  const [history, setHistory] = useState<CropDiagnosisRecord[]>([]);

  // Live Camera Modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const loadHistory = () => {
    apiFetch<{ diagnoses: CropDiagnosisRecord[] }>('/api/v1/ai/diagnoses')
      .then((res) => setHistory(res.diagnoses))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCameraLoading(false);
    setCameraError('');
  };

  const startCamera = async (mode: 'environment' | 'user') => {
    stopCameraStream();
    setCameraOpen(true);
    setCameraLoading(true);
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraLoading(false);
      setCameraError(
        lang === 'hi'
          ? 'इस ब्राउज़र या डिवाइस में लाइव कैमरा सपोर्ट उपलब्ध नहीं है। कृपया नीचे दिए गए बटन से फोटो चुनें।'
          : 'Live camera is not supported in this browser/device. Please choose a photo below.'
      );
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback for webcams/browsers that reject facingMode or resolution constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraLoading(false);
    } catch (err: any) {
      setCameraLoading(false);
      const name = String(err?.name || '');
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          lang === 'hi'
            ? 'कैमरा अनुमति बंद है। ब्राउज़र सेटिंग में कैमरा allow करें, या नीचे से फोटो अपलोड करें।'
            : 'Camera permission was denied. Allow camera access in your browser settings, or pick a photo below.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          lang === 'hi'
            ? 'इस डिवाइस में कोई कैमरा नहीं मिला। कृपया गैलरी या डिवाइस से फोटो चुनें।'
            : 'No camera was found on this device. Please upload a photo instead.'
        );
      } else {
        setCameraError(
          lang === 'hi'
            ? 'कैमरा शुरू नहीं हो सका। कृपया अनुमति जांचें या नीचे से फोटो अपलोड करें।'
            : 'Could not start camera. Please check camera permissions or upload a photo below.'
        );
      }
    }
  };

  useEffect(() => {
    if (cameraOpen && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen, cameraLoading]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const switchCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    startCamera(next);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError(
        lang === 'hi'
          ? 'कैमरा अभी तैयार नहीं है, कृपया 1 सेकंड रुककर दोबारा प्रयास करें।'
          : 'Camera is still warming up, please wait a second and try again.'
      );
      return;
    }
    const maxDim = 1280;
    let w = video.videoWidth;
    let h = video.videoHeight;
    if (w > maxDim || h > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setImageDataUrl(dataUrl);
    setError('');
    closeCamera();
  };

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.8 * 1024 * 1024) {
      setError('Image must be smaller than 4.8MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result));
      setError('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSymptoms.length === 0 && !userNotes.trim() && !imageDataUrl) {
      setError(lang === 'hi' ? 'कृपया लक्षण चुनें या फसल की फोटो अपलोड करें।' : 'Please select symptoms or upload a crop photo.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const res = await apiFetch<{ report: CropDiagnosisReport }>('/api/v1/ai/crop-doctor', {
        method: 'POST',
        body: JSON.stringify({
          crop_name: cropName,
          growth_stage: growthStage,
          symptoms: selectedSymptoms.join(', ') || 'See photo/notes',
          user_notes: userNotes,
          language: lang,
          image_data_url: imageDataUrl || undefined,
        }),
      });
      setActiveReport(res.report);
      loadHistory();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const downloadReport = (rep: CropDiagnosisReport) => {
    const content = [
      `AgriTechOne AI Crop Doctor Report`,
      `Crop: ${rep.cropName}`,
      `Detected Issue (Estimate): ${rep.detectedProblem}`,
      `Severity: ${rep.severity} (${rep.confidencePercent}% estimated confidence)`,
      `Possible Cause: ${rep.possibleCause}`,
      `\nRecommended Steps:`,
      ...rep.recommendedTreatment.map((x, i) => `${i + 1}. ${x}`),
      `\nPrevention:`,
      ...rep.preventionSteps.map((x, i) => `- ${x}`),
      `\nIrrigation: ${rep.irrigationAdvice}`,
      `Soil Care: ${rep.soilCare}`,
      `Follow-up: ${rep.followUpCare}`,
      `Consult Expert: ${rep.whenToConsultExpert}`,
      `\nDisclaimer: ${rep.disclaimer}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agritechone-crop-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#18221B] flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-[#14532D]" />
              {t(lang, 'cropDoctor')}
            </h1>
            <p className="text-sm text-[#4B594F] mt-1">
              {lang === 'hi'
                ? 'फसल की फोटो अपलोड करें या लक्षण चुनें — AI सरल हिंदी में संभावित समस्या और सुरक्षित उपाय बताएगा।'
                : 'Upload a crop photo or select symptoms for an AI-assisted estimate and safe prevention steps.'}
            </p>
          </div>
        </div>
        <div className="mt-3 p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t(lang, 'aiDisclaimer')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <form onSubmit={handleAnalyze} className="lg:col-span-5 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#18221B] mb-1.5">
              {lang === 'hi' ? '1. फसल चुनें' : '1. Select Crop'}
            </label>
            <select
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className="w-full px-3 py-2.5 border border-[#DCE3D8] rounded-xl text-sm bg-white"
            >
              {CROPS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18221B] mb-1.5">
              {lang === 'hi' ? '2. फसल की अवस्था' : '2. Growth Stage'}
            </label>
            <select
              value={growthStage}
              onChange={(e) => setGrowthStage(e.target.value)}
              className="w-full px-3 py-2.5 border border-[#DCE3D8] rounded-xl text-sm bg-white"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18221B] mb-1.5">
              {lang === 'hi' ? '3. फसल की फोटो (कैमरा या गैलरी)' : '3. Crop Photo (Camera or Upload)'}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="min-h-[44px] border border-[#DCE3D8] hover:border-[#14532D] rounded-xl px-3 py-2 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer bg-[#FAFBF8]">
                <Upload className="w-4 h-4 text-[#14532D]" />
                <span>{lang === 'hi' ? 'फोटो चुनें' : 'Upload Photo'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => startCamera(facingMode)}
                className="min-h-[44px] border border-[#DCE3D8] hover:border-[#14532D] rounded-xl px-3 py-2 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer bg-[#FAFBF8] text-[#18221B] transition-colors"
              >
                <Camera className="w-4 h-4 text-[#14532D]" />
                <span>{lang === 'hi' ? 'कैमरा खोलें' : 'Use Camera'}</span>
              </button>
              <input
                ref={fallbackInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFile}
                className="hidden"
              />
            </div>
            {imageDataUrl && (
              <div className="mt-2.5 relative rounded-xl overflow-hidden border border-[#DCE3D8] h-40">
                <img src={imageDataUrl} alt="Uploaded crop" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImageDataUrl('')}
                  className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/70 text-white text-xs"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18221B] mb-1.5">
              {lang === 'hi' ? '4. दिखाई देने वाले लक्षण' : '4. Observed Symptoms'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOM_TAGS.map((sym) => {
                const active = selectedSymptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#14532D] text-white border-[#14532D]'
                        : 'bg-[#FAFBF8] text-[#18221B] border-[#DCE3D8] hover:border-[#14532D]'
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18221B] mb-1.5">
              {lang === 'hi' ? '5. अतिरिक्त विवरण (वैकल्पिक)' : '5. Additional Notes (Optional)'}
            </label>
            <textarea
              rows={2}
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              placeholder={lang === 'hi' ? 'जैसे: पिछले 3 दिनों से कोहरा और नमी ज्यादा है...' : 'e.g. Heavy morning fog for past 3 days...'}
              className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm outline-none focus:border-[#14532D]"
            />
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

          <button
            type="submit"
            disabled={analyzing}
            className="w-full py-3 px-4 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50"
          >
            {analyzing
              ? (lang === 'hi' ? 'AI विश्लेषण हो रहा है...' : 'Analyzing Crop Health...')
              : (lang === 'hi' ? 'AI फसल जांच शुरू करें' : 'Run AI Crop Analysis')}
          </button>
        </form>

        {/* Report & History */}
        <div className="lg:col-span-7 space-y-5">
          {activeReport ? (
            <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6ECE2] pb-3">
                <div>
                  <div className="text-xs text-[#4B594F]">
                    {activeReport.cropName} · Severity: {activeReport.severity} · Confidence ~{activeReport.confidencePercent}% (Estimate)
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#18221B] mt-1">
                    {activeReport.detectedProblem}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => downloadReport(activeReport)}
                  className="px-3 py-2 rounded-xl border border-[#DCE3D8] hover:border-[#14532D] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'रिपोर्ट डाउनलोड करें' : 'Download Report'}
                </button>
              </div>

              <div className="text-sm text-[#18221B]">
                <span className="font-semibold">{lang === 'hi' ? 'संभावित कारण:' : 'Possible Cause:'}</span>{' '}
                {activeReport.possibleCause}
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#14532D] mb-1.5">
                  {lang === 'hi' ? 'सुझाए गए कदम और उपचार' : 'Recommended Next Steps & Treatment'}
                </h3>
                <ul className="space-y-1.5 text-sm text-[#18221B]">
                  {activeReport.recommendedTreatment.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E6ECE2] text-xs">
                <div className="p-3 rounded-xl bg-[#F2F5F0]">
                  <div className="font-semibold text-[#18221B] mb-1">{lang === 'hi' ? 'सिंचाई सलाह' : 'Irrigation Advice'}</div>
                  <p className="text-[#4B594F]">{activeReport.irrigationAdvice}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#F2F5F0]">
                  <div className="font-semibold text-[#18221B] mb-1">{lang === 'hi' ? 'मिट्टी देखभाल' : 'Soil Care'}</div>
                  <p className="text-[#4B594F]">{activeReport.soilCare}</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <div className="font-semibold flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'कृषि विशेषज्ञ (KVK) से कब मिलें' : 'When to Consult a KVK Expert'}
                </div>
                <p className="mt-1">{activeReport.whenToConsultExpert}</p>
              </div>

              <p className="text-[11px] text-[#4B594F]">{activeReport.disclaimer}</p>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE3D8] rounded-2xl p-6 text-center text-sm text-[#4B594F]">
              {lang === 'hi'
                ? 'बाईं ओर से अपनी फसल चुनें और AI जांच रिपोर्ट प्राप्त करें, या नीचे पिछली रिपोर्ट देखें।'
                : 'Select your crop and symptoms on the left to generate a new AI report, or inspect a past diagnosis below.'}
            </div>
          )}

          {/* Diagnosis History */}
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-[#18221B] mb-3">
              {lang === 'hi' ? 'पिछली जांच रिपोर्ट (इतिहास)' : 'Saved Diagnosis History'}
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-[#4B594F]">No saved diagnoses yet.</p>
            ) : (
              <div className="divide-y divide-[#EEF2EB]">
                {history.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setActiveReport(h.ai_report)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAFBF8] px-2 rounded-lg"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#18221B] truncate">
                        {h.ai_report.detectedProblem}
                      </div>
                      <div className="text-xs text-[#4B594F]">
                        {h.crop_name} · {h.severity} · {h.created_at.slice(0, 10)}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#14532D] shrink-0">
                      {lang === 'hi' ? 'देखें' : 'View'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'hi' ? 'लाइव कैमरा' : 'Live Camera'}
        >
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-[#DCE3D8]">
            <div className="px-4 py-3 bg-[#14532D] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Camera className="w-4 h-4" />
                <span>{lang === 'hi' ? 'फसल की फोटो खींचें' : 'Take Crop Photo'}</span>
              </div>
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Close Camera"
                className="p-1.5 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
              {!cameraError ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-6 text-center space-y-3 bg-[#18221B] text-white w-full h-full flex flex-col items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-amber-400" />
                  <p className="text-xs leading-relaxed max-w-xs">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      fallbackInputRef.current?.click();
                    }}
                    className="px-4 py-2 rounded-xl bg-white text-[#14532D] text-xs font-semibold hover:bg-emerald-50"
                  >
                    {lang === 'hi' ? 'फोटो चुनें / डिवाइस कैमरा' : 'Choose Photo Instead'}
                  </button>
                </div>
              )}

              {cameraLoading && !cameraError && (
                <div className="absolute inset-0 bg-black/60 text-white text-xs flex items-center justify-center">
                  {lang === 'hi' ? 'कैमरा खुल रहा है...' : 'Opening camera...'}
                </div>
              )}
            </div>

            {!cameraError && (
              <div className="p-3.5 bg-[#FAFBF8] border-t border-[#DCE3D8] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={switchCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE3D8] bg-white text-xs font-semibold text-[#18221B] hover:border-[#14532D]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'कैमरा बदलें' : 'Switch'}
                </button>
                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={cameraLoading}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  {lang === 'hi' ? 'फोटो खींचें' : 'Capture Photo'}
                </button>
                <button
                  type="button"
                  onClick={closeCamera}
                  className="px-3 py-2 rounded-xl border border-[#DCE3D8] bg-white text-xs font-semibold text-[#4B594F] hover:text-[#18221B]"
                >
                  {lang === 'hi' ? 'बंद करें' : 'Cancel'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
