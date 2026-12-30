import { useEffect, useState } from 'react';
import { Bell, CheckCheck, HelpCircle, PhoneCall, ShieldCheck, User as UserIcon } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Lang, User } from '../types';

export function NotificationsView({ lang, onReadAll }: { lang: Lang; onReadAll: () => void }) {
  const [notifs, setNotifs] = useState<any[]>([]);
  const [prefs, setPrefs] = useState({ in_app: true, sms: true, whatsapp: true, email: false });

  const load = () => {
    apiFetch<{ notifications: any[]; preferences: any }>('/api/v1/notifications')
      .then((d) => {
        setNotifs(d.notifications);
        if (d.preferences) {
          setPrefs({
            in_app: Boolean(d.preferences.in_app),
            sms: Boolean(d.preferences.sms),
            whatsapp: Boolean(d.preferences.whatsapp),
            email: Boolean(d.preferences.email),
          });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await apiFetch('/api/v1/notifications/read-all', { method: 'POST' });
    onReadAll();
    load();
  };

  const togglePref = async (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    await apiFetch('/api/v1/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(next),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Bell className="w-6 h-6 text-[#14532D]" />
          {lang === 'hi' ? 'सूचना केंद्र (Notifications)' : 'Notification Center'}
        </h1>
        <button
          type="button"
          onClick={markAllRead}
          className="px-4 py-2 rounded-xl border border-[#DCE3D8] hover:border-[#14532D] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <CheckCheck className="w-4 h-4" />
          {lang === 'hi' ? 'सभी को पढ़ा हुआ चिह्नित करें' : 'Mark All Read'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#DCE3D8] rounded-2xl p-5 divide-y divide-[#EEF2EB]">
          {notifs.length === 0 && <p className="text-xs text-[#4B594F]">No notifications yet.</p>}
          {notifs.map((n) => (
            <div key={n.id} className="py-3.5 flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#18221B]">
                  {lang === 'hi' ? n.title_hi : n.title_en}
                </div>
                <p className="text-xs text-[#4B594F] mt-0.5">
                  {lang === 'hi' ? n.body_hi : n.body_en}
                </p>
              </div>
              <span className="text-[11px] font-mono-num text-[#4B594F] shrink-0">
                {n.is_read ? 'Read' : 'New'}
              </span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3 h-fit">
          <h2 className="font-display text-base font-bold">{lang === 'hi' ? 'सूचना माध्यम प्राथमिकता' : 'Channel Preferences'}</h2>
          {([
            { k: 'in_app', label: 'In-App Notifications' },
            { k: 'sms', label: 'SMS Alerts (Hindi/English)' },
            { k: 'whatsapp', label: 'WhatsApp Updates' },
            { k: 'email', label: 'Email Summaries' },
          ] as const).map((ch) => (
            <label key={ch.k} className="flex items-center justify-between p-2.5 rounded-xl border border-[#E6ECE2] text-xs cursor-pointer">
              <span className="font-medium">{ch.label}</span>
              <input
                type="checkbox"
                checked={prefs[ch.k]}
                onChange={() => togglePref(ch.k)}
                className="accent-[#14532D] w-4 h-4"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SupportView({ user, lang }: { user: User; lang: Lang }) {
  const [tickets, setTickets] = useState<any[]>([]);
  const [category, setCategory] = useState('Crop Listing Help');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState(user.phone);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<{ tickets: any[] }>('/api/v1/support/tickets').then((d) => setTickets(d.tickets)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/support/tickets', {
      method: 'POST',
      body: JSON.stringify({ category, subject, description, phone }),
    });
    setSubject('');
    setDescription('');
    setMsg(lang === 'hi' ? 'आपकी सहायता शिकायत/अनुरोध दर्ज हो गया है।' : 'Support ticket submitted successfully.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-[#14532D]" />
          {lang === 'hi' ? 'किसान सहायता केंद्र और मार्गदर्शिका' : 'Farmer Support Center'}
        </h1>
        <p className="text-xs text-[#4B594F] mt-1">
          {lang === 'hi'
            ? 'रजिस्ट्रेशन, फसल लिस्टिंग, खरीदार विवाद या धोखाधड़ी की रिपोर्ट के लिए सीधी सहायता।'
            : 'Request a callback, report fraud or disputes, or learn how to list crops and connect with buyers.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={submitTicket} className="lg:col-span-6 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-[#14532D]" />
            {lang === 'hi' ? 'कॉल-बैक / शिकायत दर्ज करें' : 'Request Callback / Submit Complaint'}
          </h2>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs bg-white">
            <option value="Crop Listing Help">Crop Listing Help / फसल जोड़ने में मदद</option>
            <option value="Buyer Dispute">Buyer Dispute / खरीदार विवाद</option>
            <option value="Report Fraud">Report Fraud / धोखाधड़ी रिपोर्ट</option>
            <option value="Callback Request">Callback Request / कॉल-बैक अनुरोध</option>
          </select>
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Callback Mobile Number" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-mono-num" />
          <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your issue in Hindi or English..." className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
          {msg && <div className="text-xs text-[#16A34A] font-semibold">{msg}</div>}
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold">
            {lang === 'hi' ? 'अनुरोध भेजें' : 'Submit Support Request'}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2 text-xs">
            <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'त्वरित हिंदी मार्गदर्शिका' : 'Quick How-To Guides'}</h3>
            <p className="text-[#4B594F]">1. <strong>फसल कैसे बेचें:</strong> बाज़ार में जाकर "फसल बेचें" दबाएं, मात्रा और अनुमानित कीमत भरें।</p>
            <p className="text-[#4B594F]">2. <strong>फसल रोग जांच:</strong> AI फसल डॉक्टर में पत्ती की साफ फोटो अपलोड करें।</p>
            <p className="text-[#4B594F]">3. <strong>हेल्पलाइन:</strong> किसान कॉल सेंटर (भारत सरकार) 1800-180-1551 · बिहार कृषि पोर्टल सहायता।</p>
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2">
            <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'मेरी शिकायतें / टिकट' : 'Your Support Tickets'}</h3>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#4B594F]">No tickets submitted yet.</p>
            ) : (
              tickets.map((tk) => (
                <div key={tk.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex justify-between">
                  <div>
                    <div className="font-semibold">{tk.subject}</div>
                    <div className="text-[#4B594F]">{tk.category}</div>
                  </div>
                  <span className="uppercase font-semibold text-[#14532D]">{tk.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileView({
  user,
  lang,
  onUpdated,
}: {
  user: User;
  lang: Lang;
  onUpdated: (u: User) => void;
}) {
  const [form, setForm] = useState({
    name: user.name,
    village: user.village || '',
    block: user.block || '',
    district: user.district || 'Nalanda',
    state: user.state || 'Bihar',
    pincode: user.pincode || '',
    language: user.language || lang,
    farm_size: user.farm_size || '',
    experience_years: user.experience_years || 0,
    crop_interests: user.crop_interests || '',
    business_name: user.business_name || '',
    requestVerification: false,
  });
  const [saved, setSaved] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatar_url]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ user: User }>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify({
        ...form,
        experience_years: Number(form.experience_years),
      }),
    });
    onUpdated(res.user);
    setSaved(lang === 'hi' ? 'प्रोफ़ाइल सुरक्षित हो गई।' : 'Profile updated.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#14532D] text-white flex items-center justify-center font-bold text-lg overflow-hidden">
            {user.avatar_url && !avatarFailed ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-6 h-6" />
            )}
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#18221B]">{user.name}</h1>
            <div className="text-xs text-[#4B594F]">
              +91 {user.phone} · <span className="capitalize">{user.role}</span> · Verification:{' '}
              <strong className="text-[#14532D] uppercase">{user.verified_status.replace('_', ' ')}</strong>
            </div>
          </div>
        </div>
        <div className="text-xs text-[#4B594F] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#14532D]" />
          <span>{lang === 'hi' ? 'आधार या संवेदनशील दस्तावेज़ की आवश्यकता नहीं' : 'No Aadhaar/sensitive ID upload required'}</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold mb-1">Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Village / ग्राम</label>
          <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Block / प्रखंड</label>
          <input value={form.block} onChange={(e) => setForm({ ...form, block: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
        </div>
        <div>
          <label className="block font-semibold mb-1">District / जिला</label>
          <input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
        </div>
        <div>
          <label className="block font-semibold mb-1">PIN Code</label>
          <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm font-mono-num" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Preferred Language</label>
          <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as Lang })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm bg-white">
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="en">English</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1">Farm Size / खेत का आकार</label>
          <input value={form.farm_size} onChange={(e) => setForm({ ...form, farm_size: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Crop Interests / मुख्य फसलें</label>
          <input value={form.crop_interests} onChange={(e) => setForm({ ...form, crop_interests: e.target.value })} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
        </div>

        {user.verified_status === 'not_verified' && (
          <label className="sm:col-span-2 flex items-center gap-2 p-3 rounded-xl bg-[#F2F5F0] cursor-pointer">
            <input
              type="checkbox"
              checked={form.requestVerification}
              onChange={(e) => setForm({ ...form, requestVerification: e.target.checked })}
              className="accent-[#14532D] w-4 h-4"
            />
            <span>{lang === 'hi' ? 'एडमिन सत्यापन के लिए अनुरोध भेजें' : 'Submit profile for admin verification review'}</span>
          </label>
        )}

        {saved && <div className="sm:col-span-2 text-[#16A34A] font-semibold">{saved}</div>}

        <div className="sm:col-span-2 flex justify-end">
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold">
            {lang === 'hi' ? 'प्रोफ़ाइल सेव करें' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
