import { useEffect, useState } from 'react';
import { Bookmark, Plus, Send, Check, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { apiFetch } from '../lib/api';
import { t } from '../lib/i18n';
import type { CropListing, Lang, User } from '../types';

export function MarketplaceView({ user, lang, searchQuery }: { user: User; lang: Lang; searchQuery: string }) {
  const [tab, setTab] = useState<'browse' | 'my-listings' | 'offers' | 'orders' | 'requirements'>('browse');
  const [listings, setListings] = useState<CropListing[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [requirements, setRequirements] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add crop form
  const [cropName, setCropName] = useState('Tomato (Hybrid)');
  const [category, setCategory] = useState('Vegetables');
  const [quantity, setQuantity] = useState('25');
  const [unit, setUnit] = useState<'Quintal' | 'Kg' | 'Ton' | 'Crate'>('Quintal');
  const [expectedPrice, setExpectedPrice] = useState('2200');
  const [harvestDate, setHarvestDate] = useState('2026-12-10');
  const [district, setDistrict] = useState(user.district || 'Nalanda');
  const [pickupLocation, setPickupLocation] = useState(user.village || 'Chandi Road');
  const [description, setDescription] = useState('');

  // Offer modal state
  const [offerListing, setOfferListing] = useState<CropListing | null>(null);
  const [offeredPrice, setOfferedPrice] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [offerNotes, setOfferNotes] = useState('');
  const [enquiryText, setEnquiryText] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadAll = () => {
    apiFetch<{ listings: CropListing[] }>(`/api/v1/marketplace/listings?q=${encodeURIComponent(searchQuery)}&category=${encodeURIComponent(categoryFilter)}`)
      .then((d) => setListings(d.listings))
      .catch(() => {});
    apiFetch<{ offers: any[] }>('/api/v1/marketplace/offers').then((d) => setOffers(d.offers)).catch(() => {});
    apiFetch<{ enquiries: any[] }>('/api/v1/marketplace/enquiries').then((d) => setEnquiries(d.enquiries)).catch(() => {});
    apiFetch<{ orders: any[] }>('/api/v1/marketplace/orders').then((d) => setOrders(d.orders)).catch(() => {});
    apiFetch<{ requirements: any[] }>('/api/v1/marketplace/requirements').then((d) => setRequirements(d.requirements)).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, [searchQuery, categoryFilter]);

  const handlePublishCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/marketplace/listings', {
        method: 'POST',
        body: JSON.stringify({
          crop_name: cropName,
          crop_name_hi: cropName,
          category,
          quantity: Number(quantity),
          unit,
          expected_price: Number(expectedPrice),
          harvest_date: harvestDate,
          quality_grade: 'Grade A',
          district,
          pickup_location: pickupLocation,
          description,
          expiry_date: '2026-12-30',
        }),
      });
      setShowAddForm(false);
      setFeedback(lang === 'hi' ? 'फसल लिस्टिंग प्रकाशित हो गई!' : 'Crop listing published!');
      loadAll();
    } catch (err: any) {
      setFeedback(err.message);
    }
  };

  const handleOfferOrEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerListing) return;
    try {
      if (offeredPrice && offerQty) {
        await apiFetch('/api/v1/marketplace/offers', {
          method: 'POST',
          body: JSON.stringify({
            listing_id: offerListing.id,
            offered_price: Number(offeredPrice),
            quantity: Number(offerQty),
            notes: offerNotes,
          }),
        });
      }
      if (enquiryText.trim()) {
        await apiFetch('/api/v1/marketplace/enquiries', {
          method: 'POST',
          body: JSON.stringify({
            listing_id: offerListing.id,
            message: enquiryText,
          }),
        });
      }
      setOfferListing(null);
      setOfferedPrice('');
      setOfferQty('');
      setEnquiryText('');
      setFeedback(lang === 'hi' ? 'आपका प्रस्ताव/संदेश किसान को भेज दिया गया।' : 'Offer / enquiry sent to the farmer.');
      loadAll();
    } catch (err: any) {
      setFeedback(err.message);
    }
  };

  const handleOfferAction = async (id: number, action: 'accept' | 'reject' | 'counter', counterPrice?: number) => {
    await apiFetch(`/api/v1/marketplace/offers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action, counter_price: counterPrice }),
    });
    loadAll();
  };

  const toggleSave = async (id: number) => {
    await apiFetch(`/api/v1/marketplace/listings/${id}/save`, { method: 'POST' });
    loadAll();
  };

  const updateOrderStatus = async (id: number, status: string) => {
    await apiFetch(`/api/v1/marketplace/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18221B]">{t(lang, 'marketplace')}</h1>
          <p className="text-xs text-[#4B594F] mt-0.5">{t(lang, 'directPaymentNote')}</p>
        </div>

        {(user.role === 'farmer' || user.role === 'admin') && (
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2.5 rounded-xl bg-[#14532D] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'addCrop')}
          </button>
        )}
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46] flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')}>×</button>
        </div>
      )}

      {showAddForm && (
        <form onSubmit={handlePublishCrop} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-3 font-display font-bold text-base">
            {lang === 'hi' ? 'नई फसल बेचने के लिए दर्ज करें' : 'Publish New Crop Listing'}
          </div>
          <input required value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="Crop Name" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm bg-white">
            <option value="Vegetables">Vegetables</option>
            <option value="Grains">Grains</option>
            <option value="Pulses">Pulses</option>
            <option value="Fruits">Fruits</option>
          </select>
          <div className="flex gap-2">
            <input required type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Qty" className="w-24 px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm font-mono-num" />
            <select value={unit} onChange={(e) => setUnit(e.target.value as any)} className="flex-1 px-2 py-2 border border-[#DCE3D8] rounded-xl text-sm bg-white">
              <option value="Quintal">Quintal</option>
              <option value="Kg">Kg</option>
              <option value="Ton">Ton</option>
              <option value="Crate">Crate</option>
            </select>
          </div>
          <input required type="number" value={expectedPrice} onChange={(e) => setExpectedPrice(e.target.value)} placeholder="Expected ₹/unit" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm font-mono-num" />
          <input required type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
          <input required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
          <input required value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)} placeholder="Pickup Village/Road" className="sm:col-span-2 px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Quality & crate details" className="px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="px-4 py-2 rounded-xl border border-[#DCE3D8] text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold">Publish Listing</button>
          </div>
        </form>
      )}

      {/* Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 bg-[#EDF2EA] rounded-xl border border-[#DCE3D8]">
          {[
            { id: 'browse', label: lang === 'hi' ? 'फसल बाज़ार' : 'All Crops' },
            { id: 'offers', label: `${lang === 'hi' ? 'प्रस्ताव व पूछताछ' : 'Offers & Enquiries'} (${offers.length + enquiries.length})` },
            { id: 'orders', label: `${lang === 'hi' ? 'ऑर्डर' : 'Orders'} (${orders.length})` },
            { id: 'requirements', label: `${lang === 'hi' ? 'खरीदार मांग' : 'Buyer Needs'} (${requirements.length})` },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                tab === tb.id ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {tab === 'browse' && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white"
          >
            <option value="All">All Categories</option>
            <option value="Vegetables">Vegetables</option>
            <option value="Grains">Grains</option>
          </select>
        )}
      </div>

      {tab === 'browse' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {listings.map((item) => (
            <div key={item.id} className="bg-white border border-[#DCE3D8] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#EDF2EA] relative">
                <SafeImage
                  src={item.image_url}
                  fallbackSrc="/images/hero_bihar_farm.jpg"
                  alt={item.crop_name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => toggleSave(item.id)}
                  aria-label="Save listing"
                  className={`absolute top-2.5 right-2.5 p-2 rounded-lg bg-white/90 border border-[#DCE3D8] ${item.is_saved ? 'text-[#D97706]' : 'text-[#4B594F]'}`}
                >
                  <Bookmark className="w-4 h-4" fill={item.is_saved ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#4B594F]">
                    {item.district} · {item.quality_grade} · {item.farmer_verified === 'verified' ? 'Verified' : 'Farmer'}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#18221B] mt-0.5">
                    {lang === 'hi' ? item.crop_name_hi : item.crop_name}
                  </h3>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-lg font-bold font-mono-num text-[#14532D]">
                      ₹{item.expected_price.toLocaleString('en-IN')}/{item.unit}
                    </span>
                    <span className="text-xs font-mono-num text-[#4B594F]">
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#4B594F] line-clamp-2">{item.description}</p>
                </div>

                {item.farmer_id !== user.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setOfferListing(item);
                      setOfferedPrice(String(item.expected_price));
                      setOfferQty(String(Math.min(10, item.quantity)));
                    }}
                    className="mt-4 w-full py-2.5 px-3 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#0F3F22]"
                  >
                    {lang === 'hi' ? 'प्रस्ताव भेजें / पूछताछ करें' : 'Make Offer / Enquire'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'offers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'कीमत प्रस्ताव (Offers)' : 'Price Offers'}</h3>
            {offers.length === 0 && <p className="text-xs text-[#4B594F]">No offers yet.</p>}
            {offers.map((o) => (
              <div key={o.id} className="p-3.5 rounded-xl border border-[#E6ECE2] space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>{o.crop_name} · {o.quantity} {o.unit}</span>
                  <span className="font-mono-num text-[#14532D]">₹{o.offered_price}/{o.unit}</span>
                </div>
                <div className="text-[#4B594F]">
                  Buyer: {o.buyer_name} ({o.buyer_phone}) · Status: <strong className="uppercase">{o.status}</strong>
                  {o.counter_price && ` (Counter: ₹${o.counter_price})`}
                </div>
                {o.status === 'pending' && o.farmer_id === user.id && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOfferAction(o.id, 'accept')}
                      className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white font-semibold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOfferAction(o.id, 'counter', Math.round(o.offered_price * 1.05))}
                      className="px-3 py-1.5 rounded-lg border border-[#DCE3D8] font-semibold"
                    >
                      Counter +5%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOfferAction(o.id, 'reject')}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 font-semibold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'खरीदार पूछताछ' : 'Enquiries'}</h3>
            {enquiries.length === 0 && <p className="text-xs text-[#4B594F]">No enquiries yet.</p>}
            {enquiries.map((eq) => (
              <div key={eq.id} className="p-3.5 rounded-xl border border-[#E6ECE2] text-xs space-y-1.5">
                <div className="font-semibold text-[#18221B]">{eq.crop_name} · {eq.buyer_name}</div>
                <p className="text-[#4B594F]">{eq.message}</p>
                {eq.reply && <div className="p-2 rounded-lg bg-[#F2F5F0] text-[#14532D]">Reply: {eq.reply}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'पुष्ट ऑर्डर' : 'Confirmed Orders'}</h3>
          <p className="text-xs text-[#4B594F]">{t(lang, 'directPaymentNote')}</p>
          {orders.map((ord) => (
            <div key={ord.id} className="p-4 rounded-xl border border-[#E6ECE2] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-sm text-[#18221B]">{ord.crop_name} · {ord.quantity} {ord.unit}</div>
                <div className="text-[#4B594F]">
                  Farmer: {ord.farmer_name} · Buyer: {ord.buyer_name} · Rate: ₹{ord.agreed_price}/{ord.unit}
                </div>
                <div className="text-[11px] text-[#4B594F] mt-0.5">{ord.payment_note}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right font-mono-num font-bold text-base text-[#14532D]">
                  ₹{ord.total_amount.toLocaleString('en-IN')}
                </div>
                <select
                  value={ord.status}
                  onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                  className="px-2.5 py-1.5 border border-[#DCE3D8] rounded-lg text-xs font-semibold bg-white"
                >
                  {['confirmed', 'packed', 'dispatched', 'delivered', 'cancelled'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'requirements' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requirements.map((req) => (
            <div key={req.id} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 text-xs space-y-1.5">
              <div className="text-[#4B594F]">{req.district} · Need by {req.delivery_date}</div>
              <div className="font-display text-base font-bold text-[#18221B]">
                Looking for {req.quantity_needed} {req.unit} {req.crop_name}
              </div>
              <div className="font-mono-num font-semibold text-[#14532D]">
                Max Budget: ₹{req.max_price}/{req.unit}
              </div>
              <p className="text-[#4B594F]">{req.notes}</p>
              <div className="pt-2 text-[#18221B] font-medium">
                Buyer: {req.business_name || req.buyer_name} · {req.buyer_phone}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offer / Enquiry Modal */}
      {offerListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleOfferOrEnquiry} className="bg-white border border-[#DCE3D8] rounded-2xl w-full max-w-md p-5 space-y-3.5">
            <h3 className="font-display text-lg font-bold">
              {offerListing.crop_name} ({offerListing.district})
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Offer Price (₹/{offerListing.unit})</label>
                <input type="number" required value={offeredPrice} onChange={(e) => setOfferedPrice(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm font-mono-num" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Quantity ({offerListing.unit})</label>
                <input type="number" required max={offerListing.quantity} value={offerQty} onChange={(e) => setOfferQty(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm font-mono-num" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Message / Enquiry to Farmer</label>
              <textarea rows={2} value={enquiryText} onChange={(e) => setEnquiryText(e.target.value)} placeholder="Ask about packing, crates, or pickup timing..." className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOfferListing(null)} className="px-4 py-2 rounded-xl border border-[#DCE3D8] text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" /> Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
