import { useEffect, useState } from 'react';
import { ShieldCheck, ShoppingBag, Briefcase, Plus, Sprout, LogIn, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Lang, User } from '../types';

export function BuyerHubView({ user, lang }: { user: User; lang: Lang }) {
  const [requirements, setRequirements] = useState<any[]>([]);
  const [savedListings, setSavedListings] = useState<any[]>([]);
  const [cropName, setCropName] = useState('Tomato');
  const [qty, setQty] = useState('50');
  const [maxPrice, setMaxPrice] = useState('2300');
  const [date, setDate] = useState('2026-12-14');
  const [notes, setNotes] = useState('');

  const load = () => {
    apiFetch<{ requirements: any[] }>('/api/v1/marketplace/requirements').then((d) => setRequirements(d.requirements)).catch(() => {});
    apiFetch<{ listings: any[] }>('/api/v1/marketplace/listings').then((d) => setSavedListings(d.listings.filter((l) => l.is_saved))).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const postRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/marketplace/requirements', {
      method: 'POST',
      body: JSON.stringify({
        crop_name: cropName,
        quantity_needed: Number(qty),
        unit: 'Quintal',
        max_price: Number(maxPrice),
        district: user.district || 'Patna',
        delivery_date: date,
        notes,
      }),
    });
    setNotes('');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <ShoppingBag className="w-6 h-6 text-[#14532D]" />
          {lang === 'hi' ? 'खरीदार डैशबोर्ड और फसल मांग' : 'Buyer Hub & Crop Requirements'}
        </h1>
        <p className="text-xs text-[#4B594F] mt-1">
          Post your bulk crop requirements so verified Bihar farmers can connect directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={postRequirement} className="lg:col-span-5 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="font-display text-base font-bold">Post Crop Requirement</h2>
          <input required value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="Crop Name" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl" />
          <div className="grid grid-cols-2 gap-2.5">
            <input required type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Quantity (Qtl)" className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
            <input required type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max ₹/Qtl" className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
          </div>
          <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl" />
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Grade, packaging, delivery point..." className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white font-semibold inline-flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" /> Post Requirement
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
            <h2 className="font-display text-base font-bold">Saved Favorite Crops ({savedListings.length})</h2>
            {savedListings.length === 0 ? (
              <p className="text-xs text-[#4B594F]">Bookmark listings in Marketplace to keep track of them here.</p>
            ) : (
              savedListings.map((l) => (
                <div key={l.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex justify-between">
                  <span className="font-semibold">{l.crop_name} · {l.district}</span>
                  <span className="font-mono-num font-bold text-[#14532D]">₹{l.expected_price}/{l.unit}</span>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
            <h2 className="font-display text-base font-bold">Active Buyer Requirements</h2>
            {requirements.map((r) => (
              <div key={r.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs">
                <div className="font-semibold">{r.crop_name} · {r.quantity_needed} {r.unit} · Max ₹{r.max_price}/{r.unit}</div>
                <div className="text-[#4B594F]">{r.district} · By {r.delivery_date} · {r.notes}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProviderHubView({ user, lang }: { user: User; lang: Lang }) {
  const [tBookings, setTBookings] = useState<any[]>([]);
  const [sBookings, setSBookings] = useState<any[]>([]);
  const [eBookings, setEBookings] = useState<any[]>([]);
  const [serviceType, setServiceType] = useState<'transport' | 'storage' | 'equipment'>('transport');

  // Quick add vehicle / facility / equipment
  const [title, setTitle] = useState('');
  const [subType, setSubType] = useState('Pickup truck');
  const [rate, setRate] = useState('22');
  const [capacity, setCapacity] = useState('20');
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<{ bookings: any[] }>('/api/v1/transport/bookings').then((d) => setTBookings(d.bookings)).catch(() => {});
    apiFetch<{ bookings: any[] }>('/api/v1/storage/bookings').then((d) => setSBookings(d.bookings)).catch(() => {});
    apiFetch<{ bookings: any[] }>('/api/v1/equipment/bookings').then((d) => setEBookings(d.bookings)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const addListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (serviceType === 'transport') {
      await apiFetch('/api/v1/transport/vehicles', {
        method: 'POST',
        body: JSON.stringify({
          vehicle_type: subType,
          vehicle_name: title,
          capacity_quintals: Number(capacity),
          service_districts: `${user.district}, Patna`,
          rate_per_km: Number(rate),
          base_charge: 400,
        }),
      });
    } else if (serviceType === 'storage') {
      await apiFetch('/api/v1/storage/facilities', {
        method: 'POST',
        body: JSON.stringify({
          facility_name: title,
          storage_type: 'Cold storage',
          district: user.district || 'Nalanda',
          address: `${user.district} Agri Industrial Road`,
          total_capacity_mt: Number(capacity),
          available_capacity_mt: Number(capacity),
          price_per_quintal_month: Number(rate),
          compatible_crops: 'Potato, Tomato, Cauliflower',
        }),
      });
    } else {
      await apiFetch('/api/v1/equipment', {
        method: 'POST',
        body: JSON.stringify({
          name: title,
          category: 'Tractor',
          district: user.district || 'Nalanda',
          hourly_rate: Number(rate),
          daily_rate: Number(rate) * 6,
          operator_included: true,
          specs: 'Well-maintained agricultural equipment with operator',
        }),
      });
    }
    setTitle('');
    setMsg('Service listing published!');
  };

  const updateTransport = async (id: number, status: string) => {
    await apiFetch(`/api/v1/transport/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };
  const updateStorage = async (id: number, status: string) => {
    await apiFetch(`/api/v1/storage/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };
  const updateEquipment = async (id: number, status: string) => {
    await apiFetch(`/api/v1/equipment/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-[#14532D]" />
            {lang === 'hi' ? 'सेवा प्रदाता प्रबंधन केंद्र' : 'Service Provider Dashboard'}
          </h1>
          <p className="text-xs text-[#4B594F] mt-1">
            Manage transport vehicles, cold storage capacity, equipment inventory, and farmer booking requests.
          </p>
        </div>
        <div className="text-xs font-semibold text-[#14532D]">
          Status: {user.verified_status === 'verified' ? 'Admin Verified' : user.verified_status}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={addListing} className="lg:col-span-4 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3 text-xs h-fit">
          <h2 className="font-display text-base font-bold">Add New Service Listing</h2>
          <select value={serviceType} onChange={(e) => setServiceType(e.target.value as any)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl bg-white">
            <option value="transport">Transport Vehicle</option>
            <option value="storage">Cold Storage / Warehouse</option>
            <option value="equipment">Farm Equipment Rental</option>
          </select>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Vehicle / Facility / Machine Name" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl" />
          {serviceType === 'transport' && (
            <select value={subType} onChange={(e) => setSubType(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl bg-white">
              <option value="Tractor trolley">Tractor trolley</option>
              <option value="Pickup truck">Pickup truck</option>
              <option value="Mini truck">Mini truck</option>
              <option value="Refrigerated vehicle">Refrigerated vehicle</option>
            </select>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input required type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder={serviceType === 'storage' ? 'Capacity MT' : 'Capacity Qtl'} className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
            <input required type="number" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={serviceType === 'transport' ? '₹/km' : serviceType === 'storage' ? '₹/Qtl/mo' : '₹/hr'} className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
          </div>
          {msg && <div className="text-[#16A34A] font-semibold">{msg}</div>}
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white font-semibold">Publish Service</button>
        </form>

        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold">Transport Bookings ({tBookings.length})</h2>
            {tBookings.map((b) => (
              <div key={b.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">{b.vehicle_name} · {b.farmer_name} ({b.farmer_phone})</div>
                  <div className="text-[#4B594F]">{b.pickup_location} → {b.destination} · ₹{b.estimated_cost}</div>
                </div>
                <select value={b.status} onChange={(e) => updateTransport(b.id, e.target.value)} className="px-2.5 py-1.5 border border-[#DCE3D8] rounded-lg bg-white font-semibold">
                  {['requested', 'accepted', 'driver_assigned', 'pickup_completed', 'in_transit', 'delivered', 'cancelled'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold">Storage & Equipment Bookings ({sBookings.length + eBookings.length})</h2>
            {sBookings.map((b) => (
              <div key={`s-${b.id}`} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">[Storage] {b.facility_name} · {b.farmer_name}</div>
                  <div className="text-[#4B594F]">{b.crop_name} · {b.quantity_quintals} Qtl · ₹{b.estimated_cost}</div>
                </div>
                <select value={b.status} onChange={(e) => updateStorage(b.id, e.target.value)} className="px-2.5 py-1.5 border border-[#DCE3D8] rounded-lg bg-white font-semibold">
                  {['requested', 'confirmed', 'stored', 'released', 'cancelled'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
            {eBookings.map((b) => (
              <div key={`e-${b.id}`} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">[Equipment] {b.equipment_name} · {b.farmer_name}</div>
                  <div className="text-[#4B594F]">{b.rental_date} · {b.duration_count} {b.duration_type} · ₹{b.estimated_cost}</div>
                </div>
                <select value={b.status} onChange={(e) => updateEquipment(b.id, e.target.value)} className="px-2.5 py-1.5 border border-[#DCE3D8] rounded-lg bg-white font-semibold">
                  {['requested', 'confirmed', 'completed', 'cancelled'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminConsoleView({
  lang,
  onImpersonate,
}: {
  lang: Lang;
  onImpersonate?: (targetUser: User, token: string) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'users' | 'market' | 'tickets' | 'audit'>('users');
  const [roleFilter, setRoleFilter] = useState<'all' | 'farmer' | 'buyer' | 'provider' | 'admin'>('all');
  const [err, setErr] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [switchingId, setSwitchingId] = useState<number | null>(null);

  const load = () => {
    apiFetch('/api/v1/admin/overview')
      .then(setData)
      .catch((e) => setErr(e.message));
  };
  useEffect(() => { load(); }, []);

  const verifyUser = async (id: number, verified_status: string) => {
    await apiFetch(`/api/v1/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ verified_status }) });
    load();
  };

  const toggleSuspend = async (id: number, current: number) => {
    await apiFetch(`/api/v1/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ is_suspended: current === 0 }) });
    load();
  };

  const updateMandiPrice = async (p: any, nextModal: number) => {
    await apiFetch(`/api/v1/admin/market-prices/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        min_price: Math.round(nextModal * 0.9),
        max_price: Math.round(nextModal * 1.1),
        modal_price: nextModal,
        trend: nextModal > p.modal_price ? 'up' : nextModal < p.modal_price ? 'down' : 'stable',
      }),
    });
    load();
  };

  const resolveTicket = async (id: number) => {
    await apiFetch(`/api/v1/admin/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved', admin_notes: 'Reviewed by AgriTechOne Admin' }),
    });
    load();
  };

  if (err) return <div className="p-4 rounded-xl bg-red-50 text-red-800 text-xs">{err}</div>;
  if (!data) return <div className="p-6 text-xs text-[#4B594F]">Loading admin telemetry...</div>;

  const farmersCount = data.users.filter((u: any) => u.role === 'farmer').length;
  const buyersCount = data.users.filter((u: any) => u.role === 'buyer').length;
  const providersCount = data.users.filter((u: any) => u.role === 'provider').length;

  const handleAccessAccount = async (targetUser: any) => {
    if (!onImpersonate) return;
    setActionErr('');
    setSwitchingId(targetUser.id);
    try {
      const res = await apiFetch<{ token: string; user: User }>(
        `/api/v1/admin/impersonate/${targetUser.id}`,
        { method: 'POST' }
      );
      onImpersonate(res.user, res.token);
    } catch (e: any) {
      setActionErr(e.message || 'Could not access this account.');
    } finally {
      setSwitchingId(null);
    }
  };

  const quickAccessRole = (role: 'farmer' | 'buyer' | 'provider') => {
    const firstActive = data.users.find((u: any) => u.role === role && u.is_suspended === 0);
    if (!firstActive) {
      setActionErr(
        lang === 'hi'
          ? `कोई सक्रिय ${role} खाता उपलब्ध नहीं है।`
          : `No active ${role} account is available to access.`
      );
      return;
    }
    handleAccessAccount(firstActive);
  };

  const roleLabel = (role: string) => {
    if (role === 'provider') return lang === 'hi' ? 'सेवा प्रदाता' : 'Service Provider';
    if (role === 'buyer') return lang === 'hi' ? 'खरीदार' : 'Buyer';
    if (role === 'farmer') return lang === 'hi' ? 'किसान' : 'Farmer';
    return lang === 'hi' ? 'एडमिन' : 'Admin';
  };

  const filteredUsers =
    roleFilter === 'all' ? data.users : data.users.filter((u: any) => u.role === roleFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#14532D]" />
            {lang === 'hi' ? 'AgriTechOne एडमिन कंसोल' : 'AgriTechOne Admin Console'}
          </h1>
          <p className="text-xs text-[#4B594F] mt-0.5">
            {lang === 'hi'
              ? 'किसान, खरीदार और सेवा प्रदाता खातों को एक्सेस व सत्यापित करें, मंडी भाव अपडेट करें और ऑडिट लॉग देखें।'
              : 'Access and verify farmer, buyer & service provider accounts, update mandi prices, resolve tickets, and inspect audit logs.'}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#EDF2EA] rounded-xl border border-[#DCE3D8]">
          {(['users', 'market', 'tickets', 'audit'] as const).map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => setTab(tb)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${tab === tb ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'}`}
            >
              {tb}
            </button>
          ))}
        </div>
      </div>

      {actionErr && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3">
          <span>{actionErr}</span>
          <button
            type="button"
            onClick={() => setActionErr('')}
            className="font-semibold text-red-700 hover:underline shrink-0"
          >
            {lang === 'hi' ? 'हटाएँ' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Quick Role Account Access */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => quickAccessRole('farmer')}
          disabled={switchingId !== null || farmersCount === 0}
          className="bg-white border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/60 rounded-2xl p-4 text-left transition-colors flex items-center justify-between gap-3 disabled:opacity-50"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#14532D] flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#18221B] truncate">
                {lang === 'hi' ? 'किसान खाता एक्सेस करें' : 'Access Farmer Account'}
              </div>
              <div className="text-xs text-[#4B594F]">
                {farmersCount} {lang === 'hi' ? 'पंजीकृत किसान' : 'registered farmers'}
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#14532D] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => quickAccessRole('buyer')}
          disabled={switchingId !== null || buyersCount === 0}
          className="bg-white border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/60 rounded-2xl p-4 text-left transition-colors flex items-center justify-between gap-3 disabled:opacity-50"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FEF9C3] text-[#854D0E] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#18221B] truncate">
                {lang === 'hi' ? 'खरीदार खाता एक्सेस करें' : 'Access Buyer Account'}
              </div>
              <div className="text-xs text-[#4B594F]">
                {buyersCount} {lang === 'hi' ? 'पंजीकृत खरीदार' : 'registered buyers'}
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#14532D] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => quickAccessRole('provider')}
          disabled={switchingId !== null || providersCount === 0}
          className="bg-white border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/60 rounded-2xl p-4 text-left transition-colors flex items-center justify-between gap-3 disabled:opacity-50"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#18221B] truncate">
                {lang === 'hi' ? 'सेवा प्रदाता खाता एक्सेस करें' : 'Access Provider Account'}
              </div>
              <div className="text-xs text-[#4B594F]">
                {providersCount} {lang === 'hi' ? 'पंजीकृत सेवा प्रदाता' : 'registered providers'}
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#14532D] shrink-0" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3.5">
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">Farmers</div>
          <div className="text-2xl font-bold font-mono-num">{farmersCount}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">Buyers</div>
          <div className="text-2xl font-bold font-mono-num">{buyersCount}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">Providers</div>
          <div className="text-2xl font-bold font-mono-num">{providersCount}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">Listings</div>
          <div className="text-2xl font-bold font-mono-num">{data.listings.length}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">AI Scans</div>
          <div className="text-2xl font-bold font-mono-num">{data.metrics.aiDiagnosesCount}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">AI Chats</div>
          <div className="text-2xl font-bold font-mono-num">{data.metrics.aiMessagesCount}</div>
        </div>
      </div>

      {tab === 'users' && (
        <div className="bg-white border border-[#DCE3D8] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E6ECE2] flex flex-wrap items-center justify-between gap-2 bg-[#FAFBF8]">
            <span className="text-xs font-semibold text-[#18221B]">
              {lang === 'hi' ? 'भूमिका के अनुसार फ़िल्टर करें' : 'Filter by Role'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'farmer', 'buyer', 'provider', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    roleFilter === r
                      ? 'bg-[#14532D] text-white'
                      : 'bg-white border border-[#DCE3D8] text-[#4B594F] hover:text-[#18221B]'
                  }`}
                >
                  {r === 'all' ? (lang === 'hi' ? 'सभी' : 'All') : roleLabel(r)}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFBF8] border-b border-[#E6ECE2] text-[#4B594F]">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EB]">
                {filteredUsers.map((u: any) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#18221B]">{u.name}</div>
                      <div className="font-mono-num text-[#4B594F]">
                        {u.email ? u.email : u.phone}
                      </div>
                    </td>
                    <td className="py-3 px-4">{roleLabel(u.role)}</td>
                    <td className="py-3 px-4">
                      {u.district}
                      {u.state ? `, ${u.state}` : ''}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.verified_status}
                        onChange={(e) => verifyUser(u.id, e.target.value)}
                        className="px-2 py-1 border border-[#DCE3D8] rounded-lg bg-white"
                      >
                        <option value="not_verified">not_verified</option>
                        <option value="pending">pending</option>
                        <option value="verified">verified</option>
                        <option value="rejected">rejected</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.role !== 'admin' && (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={u.is_suspended === 1 || switchingId === u.id}
                            onClick={() => handleAccessAccount(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#14532D] text-white font-semibold hover:bg-[#0F3F22] disabled:opacity-40 whitespace-nowrap"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            {switchingId === u.id
                              ? lang === 'hi'
                                ? 'खुल रहा...'
                                : 'Opening...'
                              : lang === 'hi'
                                ? 'एक्सेस करें'
                                : 'Access'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSuspend(u.id, u.is_suspended)}
                            className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap ${u.is_suspended ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                          >
                            {u.is_suspended ? 'Restore' : 'Suspend'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'market' && (
        <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
          {data.marketPrices.map((p: any) => (
            <div key={p.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold">{p.crop_name} · {p.mandi_name} ({p.district})</div>
                <div className="text-[#4B594F]">{p.data_source} · Modal ₹{p.modal_price}/{p.unit}</div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => updateMandiPrice(p, p.modal_price - 50)} className="px-2.5 py-1 rounded-lg border border-[#DCE3D8]">-₹50</button>
                <button type="button" onClick={() => updateMandiPrice(p, p.modal_price + 50)} className="px-2.5 py-1 rounded-lg border border-[#DCE3D8]">+₹50</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
          {data.tickets.length === 0 ? <p className="text-xs text-[#4B594F]">No support tickets.</p> : data.tickets.map((t: any) => (
            <div key={t.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex items-center justify-between">
              <div>
                <div className="font-semibold">{t.subject} ({t.user_name})</div>
                <div className="text-[#4B594F]">{t.category} · {t.description}</div>
              </div>
              {t.status !== 'resolved' ? (
                <button type="button" onClick={() => resolveTicket(t.id)} className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white font-semibold">Resolve</button>
              ) : (
                <span className="text-[#16A34A] font-semibold">Resolved</span>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2 text-xs">
          {data.auditLogs.map((l: any) => (
            <div key={l.id} className="py-2 border-b border-[#EEF2EB] flex justify-between">
              <span><strong>{l.action}</strong> ({l.target_type} #{l.target_id}) · {l.details}</span>
              <span className="font-mono-num text-[#4B594F]">{l.created_at}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
