import { useEffect, useState } from 'react';
import { ExternalLink, AlertCircle, CheckCircle2, Landmark } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { t } from '../lib/i18n';
import type { AgriculturalScheme, Lang, User } from '../types';

export function SchemesFinanceView({ user, lang }: { user: User; lang: Lang }) {
  const [schemes, setSchemes] = useState<AgriculturalScheme[]>([]);
  const [scope, setScope] = useState<'All' | 'Central' | 'Bihar State'>('All');
  const [requests, setRequests] = useState<any[]>([]);

  // Preliminary Eligibility Guidance State
  const [hasLandRecord, setHasLandRecord] = useState('yes');
  const [hasBiharDbt, setHasBiharDbt] = useState('yes');
  const [interestType, setInterestType] = useState<'loan' | 'insurance' | 'scheme'>('loan');
  const [selectedProgram, setSelectedProgram] = useState('Kisan Credit Card (KCC)');
  const [landAcres, setLandAcres] = useState('2.5');
  const [notes, setNotes] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const load = () => {
    apiFetch<{ schemes: AgriculturalScheme[] }>(`/api/v1/schemes?scope=${encodeURIComponent(scope)}`)
      .then((d) => setSchemes(d.schemes))
      .catch(() => {});
    apiFetch<{ requests: any[] }>('/api/v1/assistance-requests')
      .then((d) => setRequests(d.requests))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [scope]);

  const submitAssistance = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ request: any }>('/api/v1/assistance-requests', {
      method: 'POST',
      body: JSON.stringify({
        scheme_or_loan_type: selectedProgram,
        category: interestType,
        district: user.district || 'Nalanda',
        land_acres: Number(landAcres || 0),
        notes,
      }),
    });
    setRequests((prev) => [res.request, ...prev]);
    setNotes('');
    setSubmittedMsg(lang === 'hi' ? 'सहायता अनुरोध दर्ज हो गया है।' : 'Guidance request submitted.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#18221B] flex items-center gap-2">
              <Landmark className="w-6 h-6 text-[#14532D]" />
              {lang === 'hi' ? 'सरकारी योजनाएं, कृषि लोन और फसल बीमा' : 'Government Schemes, Loans & Insurance'}
            </h1>
            <p className="text-xs text-[#4B594F] mt-1">
              {lang === 'hi'
                ? 'केंद्र और बिहार सरकार की सत्यापित योजनाओं, KCC और फसल सहायता की जानकारी।'
                : 'Verified Central & Bihar State schemes, Kisan Credit Card (KCC), and crop insurance guidance.'}
            </p>
          </div>
          <div className="inline-flex p-1 bg-[#EDF2EA] rounded-xl border border-[#DCE3D8]">
            {(['All', 'Central', 'Bihar State'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScope(sc)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  scope === sc ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t(lang, 'loanDisclaimer')}</span>
        </div>
      </div>

      {/* Preliminary Eligibility Checker + Assistance Request */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={submitAssistance} className="lg:col-span-6 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3.5">
          <h2 className="font-display text-lg font-bold text-[#18221B]">
            {lang === 'hi' ? 'प्रारंभिक पात्रता जांच और आवेदन सहायता' : 'Preliminary Eligibility & Application Guidance'}
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                {lang === 'hi' ? 'क्या आपके पास भूमि रसीद / LPC है?' : 'Land Record / Lease Proof?'}
              </label>
              <select value={hasLandRecord} onChange={(e) => setHasLandRecord(e.target.value)} className="w-full px-2.5 py-2 border border-[#DCE3D8] rounded-xl bg-white">
                <option value="yes">{lang === 'hi' ? 'हां (रैयत / बटाईदार प्रमाण)' : 'Yes (Owner / Tenant Proof)'}</option>
                <option value="no">{lang === 'hi' ? 'अभी नहीं' : 'Not yet'}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">
                {lang === 'hi' ? 'बिहार DBT किसान पंजीकरण?' : 'Bihar DBT Registration?'}
              </label>
              <select value={hasBiharDbt} onChange={(e) => setHasBiharDbt(e.target.value)} className="w-full px-2.5 py-2 border border-[#DCE3D8] rounded-xl bg-white">
                <option value="yes">{lang === 'hi' ? 'हां, पंजीकृत है' : 'Yes, Registered'}</option>
                <option value="no">{lang === 'hi' ? 'नहीं, करवाना है' : 'No, Need Help'}</option>
              </select>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F2F5F0] text-xs space-y-1">
            <div className="font-semibold text-[#14532D] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'hi' ? 'प्रारंभिक मार्गदर्शन (अनुमान):' : 'Preliminary Guidance:'}
            </div>
            <p className="text-[#18221B]">
              {hasBiharDbt === 'yes' && hasLandRecord === 'yes'
                ? (lang === 'hi'
                    ? 'आप PM-KISAN, बिहार कृषि यांत्रिकरण अनुदान, KCC और बिहार राज्य फसल सहायता योजना के लिए आवेदन की प्रारंभिक शर्तें पूरी करते दिखते हैं।'
                    : 'You appear to meet basic document readiness for KCC, Bihar Krishi Yantrikaran, and Bihar Rajya Fasal Sahayata Yojana.')
                : (lang === 'hi'
                    ? 'सबसे पहले dbtagriculture.bihar.gov.in पर किसान पंजीकरण (DBT) पूरा करें और भूमि या बटाईदार स्व-घोषणा तैयार रखें।'
                    : 'Complete Bihar DBT Farmer Registration first and prepare land/lease proof before visiting your bank or CSC.')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">{lang === 'hi' ? 'श्रेणी' : 'Category'}</label>
              <select value={interestType} onChange={(e) => setInterestType(e.target.value as any)} className="w-full px-2.5 py-2 border border-[#DCE3D8] rounded-xl bg-white">
                <option value="loan">Loan (KCC / Crop / Equipment)</option>
                <option value="insurance">Insurance (PMFBY / Fasal Sahayata)</option>
                <option value="scheme">Govt Subsidy Scheme</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">{lang === 'hi' ? 'भूमि (एकड़)' : 'Land Area (Acres)'}</label>
              <input type="number" step="0.1" value={landAcres} onChange={(e) => setLandAcres(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
            </div>
          </div>

          <input
            value={selectedProgram}
            onChange={(e) => setSelectedProgram(e.target.value)}
            placeholder="Scheme / Loan Name (e.g. KCC)"
            className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={lang === 'hi' ? 'नजदीकी बैंक या सहायता संबंधी प्रश्न...' : 'Preferred bank branch or question...'}
            className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs"
          />

          {submittedMsg && <div className="text-xs text-[#16A34A] font-semibold">{submittedMsg}</div>}

          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold">
            {lang === 'hi' ? 'आवेदन मार्गदर्शन अनुरोध दर्ज करें' : 'Request Application Guidance'}
          </button>
        </form>

        <div className="lg:col-span-6 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#18221B]">
            {lang === 'hi' ? 'मेरे सहायता अनुरोध' : 'Your Assistance Requests'}
          </h2>
          {requests.length === 0 ? (
            <p className="text-xs text-[#4B594F]">No requests submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {requests.map((r) => (
                <div key={r.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex justify-between">
                  <div>
                    <div className="font-semibold text-[#18221B]">{r.scheme_or_loan_type}</div>
                    <div className="text-[#4B594F]">{r.category} · {r.district} · {r.land_acres} Acres</div>
                  </div>
                  <span className="uppercase font-semibold text-[#14532D]">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Verified Schemes List */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {schemes.map((s) => (
          <div key={s.id} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="text-xs text-[#4B594F]">
                {s.scope} · {s.category} · Verified {s.last_verified_date}
              </div>
              <h3 className="font-display text-lg font-bold text-[#18221B]">
                {lang === 'hi' ? s.title_hi : s.title_en}
              </h3>
              <p className="text-xs text-[#4B594F] leading-relaxed">
                {lang === 'hi' ? s.description_hi : s.description_en}
              </p>
              <div className="text-xs">
                <strong>{lang === 'hi' ? 'लाभ:' : 'Benefits:'}</strong> {lang === 'hi' ? s.benefits_hi : s.benefits_en}
              </div>
              <div className="text-xs">
                <strong>{lang === 'hi' ? 'पात्रता:' : 'Eligibility:'}</strong> {lang === 'hi' ? s.eligibility_hi : s.eligibility_en}
              </div>
              <div className="text-xs text-[#4B594F]">
                <strong>{lang === 'hi' ? 'दस्तावेज़:' : 'Documents:'}</strong> {s.documents.join(', ')}
              </div>
              <div className="text-xs text-[#4B594F]">
                <strong>{lang === 'hi' ? 'अंतिम तिथि:' : 'Deadline:'}</strong> {s.deadline}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E6ECE2] flex items-center justify-between text-xs">
              <span className="text-[#4B594F] truncate max-w-[65%]">{s.official_source}</span>
              <a
                href={s.official_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline"
              >
                {lang === 'hi' ? 'आधिकारिक पोर्टल' : 'Official Link'}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
