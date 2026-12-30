import { useEffect, useState } from 'react';
import { Truck, Warehouse, Wrench, MapPin, Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { BiharMap } from '../components/BiharMap';
import { SafeImage } from '../components/SafeImage';
import type { Lang, User } from '../types';

export function ServicesView({ user, lang }: { user: User; lang: Lang }) {
  const [tab, setTab] = useState<'transport' | 'storage' | 'equipment'>('transport');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [tBookings, setTBookings] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [sBookings, setSBookings] = useState<any[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [eBookings, setEBookings] = useState<any[]>([]);

  // Transport booking modal/inline state
  const [pickup, setPickup] = useState(user.village ? `${user.village}, ${user.district}` : 'Chandi, Nalanda');
  const [dest, setDest] = useState('Mithapur Mandi, Patna');
  const [distKm, setDistKm] = useState('48');
  const [tCrop, setTCrop] = useState('Tomato');
  const [tQty, setTQty] = useState('15');
  const [tDate, setTDate] = useState('2026-12-12');

  // Storage booking state
  const [sCrop, setSCrop] = useState('Potato');
  const [sQty, setSQty] = useState('25');
  const [sMonths, setSMonths] = useState('3');

  // Equipment booking state
  const [eqDate, setEqDate] = useState('2026-12-10');
  const [eqType, setEqType] = useState<'hourly' | 'daily'>('hourly');
  const [eqCount, setEqCount] = useState('3');

  const [notice, setNotice] = useState('');

  const load = () => {
    apiFetch<{ vehicles: any[] }>('/api/v1/transport/vehicles').then((d) => setVehicles(d.vehicles)).catch(() => {});
    apiFetch<{ bookings: any[] }>('/api/v1/transport/bookings').then((d) => setTBookings(d.bookings)).catch(() => {});
    apiFetch<{ facilities: any[] }>('/api/v1/storage/facilities').then((d) => setFacilities(d.facilities)).catch(() => {});
    apiFetch<{ bookings: any[] }>('/api/v1/storage/bookings').then((d) => setSBookings(d.bookings)).catch(() => {});
    apiFetch<{ equipment: any[] }>('/api/v1/equipment').then((d) => setEquipment(d.equipment)).catch(() => {});
    apiFetch<{ bookings: any[] }>('/api/v1/equipment/bookings').then((d) => setEBookings(d.bookings)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const bookTransport = async (vehicleId: number) => {
    try {
      await apiFetch('/api/v1/transport/bookings', {
        method: 'POST',
        body: JSON.stringify({
          vehicle_id: vehicleId,
          pickup_location: pickup,
          destination: dest,
          crop_type: tCrop,
          quantity_quintals: Number(tQty),
          required_date: tDate,
          estimated_distance_km: Number(distKm),
        }),
      });
      setNotice(lang === 'hi' ? 'परिवहन बुकिंग अनुरोध भेज दिया गया।' : 'Transport booking request sent.');
      load();
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const bookStorage = async (facilityId: number) => {
    try {
      await apiFetch('/api/v1/storage/bookings', {
        method: 'POST',
        body: JSON.stringify({
          facility_id: facilityId,
          crop_name: sCrop,
          quantity_quintals: Number(sQty),
          duration_months: Number(sMonths),
          start_date: tDate,
        }),
      });
      setNotice(lang === 'hi' ? 'स्टोरेज बुकिंग अनुरोध भेज दिया गया।' : 'Storage booking request sent.');
      load();
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const bookEquipment = async (equipmentId: number) => {
    try {
      await apiFetch('/api/v1/equipment/bookings', {
        method: 'POST',
        body: JSON.stringify({
          equipment_id: equipmentId,
          rental_date: eqDate,
          duration_type: eqType,
          duration_count: Number(eqCount),
          location: pickup,
        }),
      });
      setNotice(lang === 'hi' ? 'कृषि यंत्र बुकिंग अनुरोध भेज दिया गया।' : 'Equipment rental request sent.');
      load();
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18221B]">
            {lang === 'hi' ? 'परिवहन, कोल्ड स्टोरेज और कृषि यंत्र सेवाएं' : 'Transport, Cold Storage & Equipment Rentals'}
          </h1>
          <p className="text-xs text-[#4B594F] mt-0.5">
            {lang === 'hi'
              ? 'प्रदाता द्वारा दी गई दरों के आधार पर अनुमानित शुल्क दिखाया गया है।'
              : 'Estimated costs are calculated transparently from provider rate cards.'}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#EDF2EA] rounded-xl border border-[#DCE3D8]">
          {[
            { id: 'transport', label: lang === 'hi' ? 'परिवहन' : 'Transport', icon: Truck },
            { id: 'storage', label: lang === 'hi' ? 'कोल्ड स्टोरेज' : 'Storage', icon: Warehouse },
            { id: 'equipment', label: lang === 'hi' ? 'यंत्र किराया' : 'Equipment', icon: Wrench },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id as any)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                  tab === tb.id ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46] flex justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>×</button>
        </div>
      )}

      {tab === 'transport' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder="Pickup location" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Destination mandi" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input value={tCrop} onChange={(e) => setTCrop(e.target.value)} placeholder="Crop" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input type="number" value={distKm} onChange={(e) => setDistKm(e.target.value)} placeholder="Distance km" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-mono-num" />
            <input type="date" value={tDate} onChange={(e) => setTDate(e.target.value)} className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vehicles.map((v) => {
              const est = Math.round(v.base_charge + Number(distKm || 30) * v.rate_per_km);
              return (
                <div key={v.id} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#4B594F] flex items-center justify-between">
                      <span>{v.vehicle_type} · {v.verified ? 'Admin Verified' : 'Unverified'}</span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-[#D97706]">
                        <Star className="w-3.5 h-3.5" fill="currentColor" /> {v.rating}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#18221B] mt-1">{v.vehicle_name}</h3>
                    <div className="text-xs text-[#4B594F] mt-1">
                      {v.provider_name} · {v.service_districts} · Cap {v.capacity_quintals} Qtl
                    </div>
                    <div className="mt-3 flex items-baseline justify-between border-t border-[#E6ECE2] pt-3">
                      <span className="text-xs text-[#4B594F]">
                        Est. for {distKm} km (₹{v.base_charge} + ₹{v.rate_per_km}/km)
                      </span>
                      <span className="text-lg font-bold font-mono-num text-[#14532D]">₹{est.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => bookTransport(v.id)}
                    className="mt-4 w-full py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#0F3F22]"
                  >
                    {lang === 'hi' ? 'बुकिंग अनुरोध भेजें' : 'Request Transport Booking'}
                  </button>
                </div>
              );
            })}
          </div>

          {tBookings.length > 0 && (
            <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'मेरी परिवहन बुकिंग' : 'Your Transport Bookings'}</h3>
              {tBookings.map((b) => (
                <div key={b.id} className="p-3 rounded-xl border border-[#E6ECE2] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold">{b.vehicle_name} ({b.crop_type} · {b.quantity_quintals} Qtl)</div>
                    <div className="text-[#4B594F]">{b.pickup_location} → {b.destination} · {b.required_date}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num font-bold text-[#14532D]">Est. ₹{b.estimated_cost}</div>
                    <div className="uppercase font-semibold text-[#4B594F]">{b.status.replace('_', ' ')}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'storage' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-[#DCE3D8] rounded-2xl p-4 grid grid-cols-3 gap-3">
                <input value={sCrop} onChange={(e) => setSCrop(e.target.value)} placeholder="Crop" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
                <input type="number" value={sQty} onChange={(e) => setSQty(e.target.value)} placeholder="Quintals" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-mono-num" />
                <input type="number" value={sMonths} onChange={(e) => setSMonths(e.target.value)} placeholder="Months" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-mono-num" />
              </div>

              {facilities.map((f) => (
                <div key={f.id} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2">
                  <div className="text-xs text-[#4B594F]">
                    {f.storage_type} · {f.district} · {f.verified ? 'Verified Facility' : 'Pending Verification'}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#18221B]">{f.facility_name}</h3>
                  <div className="text-xs text-[#4B594F] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {f.address}
                  </div>
                  <div className="text-xs text-[#4B594F]">
                    Reported Available: <strong className="font-mono-num text-[#18221B]">{f.available_capacity_mt} MT</strong> / {f.total_capacity_mt} MT · Crops: {f.compatible_crops}
                  </div>
                  <div className="pt-2 border-t border-[#E6ECE2] flex items-center justify-between">
                    <span className="font-mono-num font-bold text-[#14532D]">₹{f.price_per_quintal_month}/Qtl/month</span>
                    <button
                      type="button"
                      onClick={() => bookStorage(f.id)}
                      className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold"
                    >
                      {lang === 'hi' ? 'बुक करें' : 'Request Space'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <BiharMap
                lang={lang}
                title={lang === 'hi' ? 'कोल्ड स्टोरेज मानचित्र' : 'Storage & Cold Hubs'}
                points={facilities.map((f) => ({
                  id: f.id,
                  label: f.facility_name,
                  district: f.district,
                  lat: f.lat,
                  lng: f.lng,
                  primaryMetric: `${f.available_capacity_mt} MT free`,
                  secondaryMetric: `₹${f.price_per_quintal_month}/Qtl/mo`,
                }))}
              />

              {sBookings.length > 0 && (
                <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
                  <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'स्टोरेज बुकिंग' : 'Storage Bookings'}</h3>
                  {sBookings.map((sb) => (
                    <div key={sb.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex justify-between">
                      <div>
                        <div className="font-semibold">{sb.facility_name}</div>
                        <div className="text-[#4B594F]">{sb.crop_name} · {sb.quantity_quintals} Qtl · {sb.duration_months} mo</div>
                      </div>
                      <div className="text-right font-mono-num font-bold text-[#14532D]">
                        ₹{sb.estimated_cost}
                        <div className="text-[11px] font-sans uppercase text-[#4B594F]">{sb.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'equipment' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="date" value={eqDate} onChange={(e) => setEqDate(e.target.value)} className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <select value={eqType} onChange={(e) => setEqType(e.target.value as any)} className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs bg-white">
              <option value="hourly">Hourly Rental</option>
              <option value="daily">Daily Rental</option>
            </select>
            <input type="number" min={1} max={24} value={eqCount} onChange={(e) => setEqCount(e.target.value)} placeholder="Hours / Days" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-mono-num" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {equipment.map((eq) => (
              <div key={eq.id} className="bg-white border border-[#DCE3D8] rounded-2xl overflow-hidden flex flex-col">
                {eq.image_url && (
                  <div className="h-44 bg-[#EDF2EA]">
                    <SafeImage
                      src={eq.image_url}
                      fallbackSrc="/images/service_tractor_field.jpg"
                      alt={eq.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#4B594F]">
                      {eq.category} · {eq.district} · {eq.operator_included ? 'Operator Included' : 'Self-operated'}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#18221B] mt-1">
                      {lang === 'hi' ? eq.name_hi : eq.name}
                    </h3>
                    <p className="text-xs text-[#4B594F] mt-1">{eq.specs}</p>
                    <div className="mt-3 flex items-center justify-between text-xs border-t border-[#E6ECE2] pt-3">
                      <span className="font-mono-num font-bold text-[#14532D]">₹{eq.hourly_rate}/hr · ₹{eq.daily_rate}/day</span>
                      <span className="text-[#4B594F]">{eq.provider_name}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => bookEquipment(eq.id)}
                    className="mt-4 w-full py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold"
                  >
                    {lang === 'hi' ? 'किराए पर बुक करें' : 'Book Equipment'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {eBookings.length > 0 && (
            <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'यंत्र किराया बुकिंग' : 'Equipment Bookings'}</h3>
              {eBookings.map((eb) => (
                <div key={eb.id} className="p-3 rounded-xl border border-[#E6ECE2] text-xs flex justify-between">
                  <div>
                    <div className="font-semibold">{eb.equipment_name}</div>
                    <div className="text-[#4B594F]">{eb.rental_date} · {eb.duration_count} {eb.duration_type}</div>
                  </div>
                  <div className="text-right font-mono-num font-bold text-[#14532D]">
                    ₹{eb.estimated_cost}
                    <div className="text-[11px] font-sans uppercase text-[#4B594F]">{eb.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
