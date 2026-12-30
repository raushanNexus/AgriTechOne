import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { CheckCircle2, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Farm, Lang, User } from '../types';

export function FarmManagementView({ user, lang, initialMode = 'ledger' }: { user: User; lang: Lang; initialMode?: 'farms' | 'ledger' }) {
  const [tab, setTab] = useState<'farms' | 'calendar' | 'ledger'>(initialMode === 'farms' ? 'farms' : 'ledger');
  const [farms, setFarms] = useState<Farm[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);

  // Farm form
  const [farmName, setFarmName] = useState('');
  const [farmLocation, setFarmLocation] = useState(user.village || 'Chandi');
  const [areaAcres, setAreaAcres] = useState('1.5');
  const [soilType, setSoilType] = useState('Alluvial Loam');
  const [irrigation, setIrrigation] = useState('Solar Borewell');
  const [currentCrop, setCurrentCrop] = useState('Tomato');

  // Expense form
  const [expCrop, setExpCrop] = useState('Tomato');
  const [expCat, setExpCat] = useState('Fertilizer');
  const [expAmt, setExpAmt] = useState('');
  const [expDate, setExpDate] = useState('2026-12-03');

  // Income form
  const [incCrop, setIncCrop] = useState('Tomato');
  const [incQty, setIncQty] = useState('');
  const [incPrice, setIncPrice] = useState('');
  const [incBuyer, setIncBuyer] = useState('');
  const [incDate, setIncDate] = useState('2026-12-03');

  // Activity form
  const [actCrop, setActCrop] = useState('Tomato');
  const [actTitle, setActTitle] = useState('');
  const [actDate, setActDate] = useState('2026-12-08');

  const load = () => {
    apiFetch<{ farms: Farm[] }>('/api/v1/farmer/farms').then((d) => setFarms(d.farms)).catch(() => {});
    apiFetch<{ activities: any[] }>('/api/v1/farmer/activities').then((d) => setActivities(d.activities)).catch(() => {});
    apiFetch<{ expenses: any[]; incomes: any[] }>('/api/v1/farmer/ledger').then((d) => {
      setExpenses(d.expenses);
      setIncomes(d.incomes);
    }).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setTab(initialMode === 'farms' ? 'farms' : 'ledger');
  }, [initialMode]);

  const addFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/farmer/farms', {
      method: 'POST',
      body: JSON.stringify({
        name: farmName,
        location: farmLocation,
        district: user.district || 'Nalanda',
        area_acres: Number(areaAcres),
        soil_type: soilType,
        irrigation_source: irrigation,
        current_crop: currentCrop,
        growth_stage: 'Vegetative',
      }),
    });
    setFarmName('');
    load();
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/farmer/expenses', {
      method: 'POST',
      body: JSON.stringify({
        crop_name: expCrop,
        category: expCat,
        amount: Number(expAmt),
        expense_date: expDate,
      }),
    });
    setExpAmt('');
    load();
  };

  const addIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/farmer/incomes', {
      method: 'POST',
      body: JSON.stringify({
        crop_name: incCrop,
        quantity: Number(incQty),
        unit: 'Quintal',
        sale_price: Number(incPrice),
        buyer_name: incBuyer,
        sale_date: incDate,
      }),
    });
    setIncQty('');
    setIncPrice('');
    setIncBuyer('');
    load();
  };

  const addActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/farmer/activities', {
      method: 'POST',
      body: JSON.stringify({
        crop_name: actCrop,
        activity_type: 'Reminder',
        title: actTitle,
        due_date: actDate,
      }),
    });
    setActTitle('');
    load();
  };

  const toggleActivity = async (id: number) => {
    await apiFetch(`/api/v1/farmer/activities/${id}/toggle`, { method: 'PATCH' });
    load();
  };

  const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalInc = incomes.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const estProfit = totalInc - totalExp;

  // Build crop comparison chart data
  const cropMap = new Map<string, { crop: string; recordedExpense: number; recordedRevenue: number }>();
  for (const e of expenses) {
    const cur = cropMap.get(e.crop_name) || { crop: e.crop_name, recordedExpense: 0, recordedRevenue: 0 };
    cur.recordedExpense += Number(e.amount);
    cropMap.set(e.crop_name, cur);
  }
  for (const inc of incomes) {
    const cur = cropMap.get(inc.crop_name) || { crop: inc.crop_name, recordedExpense: 0, recordedRevenue: 0 };
    cur.recordedRevenue += Number(inc.total_amount);
    cropMap.set(inc.crop_name, cur);
  }
  const chartData = Array.from(cropMap.values());

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18221B]">
            {lang === 'hi' ? 'मेरा खेत, कैलेंडर और खर्च-आय खाता' : 'Farm Management, Calendar & Financial Ledger'}
          </h1>
          <p className="text-xs text-[#4B594F] mt-0.5">
            {lang === 'hi' ? 'दर्ज वास्तविक आंकड़े और अनुमानित लाभ स्पष्ट रूप से दिखाए गए हैं।' : 'Recorded amounts vs. estimated net margin are clearly separated.'}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#EDF2EA] rounded-xl border border-[#DCE3D8]">
          {[
            { id: 'ledger', label: lang === 'hi' ? 'खर्च व आय' : 'Expenses & Sales' },
            { id: 'farms', label: lang === 'hi' ? 'मेरे खेत' : 'My Farms' },
            { id: 'calendar', label: lang === 'hi' ? 'खेती कैलेंडर' : 'Crop Calendar' },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === tb.id ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'}`}
            >
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'farms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={addFarm} className="lg:col-span-4 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold">{lang === 'hi' ? 'नया खेत जोड़ें' : 'Add Farm Plot'}</h2>
            <input required value={farmName} onChange={(e) => setFarmName(e.target.value)} placeholder="Plot Name" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input required value={farmLocation} onChange={(e) => setFarmLocation(e.target.value)} placeholder="Village / Location" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input required type="number" step="0.1" value={areaAcres} onChange={(e) => setAreaAcres(e.target.value)} placeholder="Area (Acres)" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-mono-num" />
            <input required value={soilType} onChange={(e) => setSoilType(e.target.value)} placeholder="Soil Type" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input required value={irrigation} onChange={(e) => setIrrigation(e.target.value)} placeholder="Irrigation Source" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input required value={currentCrop} onChange={(e) => setCurrentCrop(e.target.value)} placeholder="Current Crop" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Save Farm Plot
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {farms.map((f) => (
              <div key={f.id} className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2 text-xs">
                <div className="text-[#4B594F]">{f.district} · {f.area_acres} Acres</div>
                <h3 className="font-display text-lg font-bold text-[#18221B]">{f.name}</h3>
                <div><strong>Current Crop:</strong> {f.current_crop} ({f.growth_stage})</div>
                <div><strong>Soil:</strong> {f.soil_type}</div>
                <div><strong>Irrigation:</strong> {f.irrigation_source}</div>
                {f.crop_history && <div className="text-[#4B594F]">History: {f.crop_history}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={addActivity} className="lg:col-span-4 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold">{lang === 'hi' ? 'नया कार्य जोड़ें' : 'Add Calendar Reminder'}</h2>
            <input required value={actCrop} onChange={(e) => setActCrop(e.target.value)} placeholder="Crop" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input required value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="Task (e.g. Second irrigation)" className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <input required type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} className="w-full px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold">Add Reminder</button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-2.5">
            {activities.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => toggleActivity(a.id)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-[#E6ECE2] hover:bg-[#FAFBF8] text-left text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className={`w-4 h-4 ${a.completed ? 'text-[#16A34A]' : 'text-[#CBD5E1]'}`} />
                  <div>
                    <div className={`font-semibold ${a.completed ? 'line-through text-[#4B594F]' : 'text-[#18221B]'}`}>{a.title}</div>
                    <div className="text-[#4B594F]">{a.crop_name} · {a.activity_type}</div>
                  </div>
                </div>
                <span className="font-mono-num text-[#4B594F]">{a.due_date}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F]">Recorded Total Expenses</div>
              <div className="text-2xl font-bold font-mono-num text-[#18221B] mt-1">₹{totalExp.toLocaleString('en-IN')}</div>
            </div>
            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F]">Recorded Sales Revenue</div>
              <div className="text-2xl font-bold font-mono-num text-[#16A34A] mt-1">₹{totalInc.toLocaleString('en-IN')}</div>
            </div>
            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F]">Estimated Net Margin (Recorded Sales − Expenses)</div>
              <div className={`text-2xl font-bold font-mono-num mt-1 ${estProfit >= 0 ? 'text-[#14532D]' : 'text-red-700'}`}>
                ₹{estProfit.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
            <h3 className="font-display text-base font-bold mb-3">Crop-Wise Recorded Expenses vs Revenue</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE2" />
                  <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="recordedExpense" name="Recorded Expense (₹)" fill="#D97706" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="recordedRevenue" name="Recorded Revenue (₹)" fill="#14532D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-4">
              <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'खेती खर्च जोड़ें' : 'Record Expense'}</h3>
              <form onSubmit={addExpense} className="grid grid-cols-2 gap-2.5 text-xs">
                <input required value={expCrop} onChange={(e) => setExpCrop(e.target.value)} placeholder="Crop" className="px-3 py-2 border border-[#DCE3D8] rounded-xl" />
                <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="px-2.5 py-2 border border-[#DCE3D8] rounded-xl bg-white">
                  {['Seeds', 'Fertilizer', 'Pesticides', 'Labour', 'Irrigation', 'Machinery', 'Transport', 'Other'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input required type="number" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} placeholder="Amount (₹)" className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
                <input required type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="px-3 py-2 border border-[#DCE3D8] rounded-xl" />
                <button type="submit" className="col-span-2 py-2.5 rounded-xl bg-[#14532D] text-white font-semibold">Add Expense</button>
              </form>
              <div className="divide-y divide-[#EEF2EB] text-xs">
                {expenses.map((e) => (
                  <div key={e.id} className="py-2 flex justify-between">
                    <span>{e.crop_name} · {e.category} ({e.expense_date})</span>
                    <span className="font-mono-num font-semibold">₹{Number(e.amount).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-4">
              <h3 className="font-display text-base font-bold">{lang === 'hi' ? 'फसल बिक्री दर्ज करें' : 'Record Crop Sale'}</h3>
              <form onSubmit={addIncome} className="grid grid-cols-2 gap-2.5 text-xs">
                <input required value={incCrop} onChange={(e) => setIncCrop(e.target.value)} placeholder="Crop Sold" className="px-3 py-2 border border-[#DCE3D8] rounded-xl" />
                <input required value={incBuyer} onChange={(e) => setIncBuyer(e.target.value)} placeholder="Buyer Name" className="px-3 py-2 border border-[#DCE3D8] rounded-xl" />
                <input required type="number" value={incQty} onChange={(e) => setIncQty(e.target.value)} placeholder="Qty (Quintal)" className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
                <input required type="number" value={incPrice} onChange={(e) => setIncPrice(e.target.value)} placeholder="Price/Qtl (₹)" className="px-3 py-2 border border-[#DCE3D8] rounded-xl font-mono-num" />
                <input required type="date" value={incDate} onChange={(e) => setIncDate(e.target.value)} className="col-span-2 px-3 py-2 border border-[#DCE3D8] rounded-xl" />
                <button type="submit" className="col-span-2 py-2.5 rounded-xl bg-[#14532D] text-white font-semibold">Record Sale</button>
              </form>
              <div className="divide-y divide-[#EEF2EB] text-xs">
                {incomes.map((i) => (
                  <div key={i.id} className="py-2 flex justify-between">
                    <span>{i.crop_name} ({i.quantity} {i.unit}) · {i.buyer_name}</span>
                    <span className="font-mono-num font-semibold text-[#16A34A]">₹{Number(i.total_amount).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
