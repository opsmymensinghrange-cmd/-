import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  limit, 
  where,
  getDocs
} from 'firebase/firestore';
import { 
  Wallet, 
  Plus, 
  Search, 
  Filter,
  X,
  CreditCard,
  User,
  ArrowUpRight
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface Installment {
  id: string;
  memberId: string;
  amount: number;
  date: any;
  type: 'Weekly' | 'Monthly';
  collectedBy: string;
  notes?: string;
}

interface MemberOption {
  memberId: string;
  name: string;
}

export default function Installments() {
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<MemberOption[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    memberId: '',
    amount: '',
    type: 'Weekly' as const,
    notes: ''
  });

  useEffect(() => {
    // Real-time installments
    const q = query(collection(db, 'installments'), orderBy('date', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Installment[];
      setInstallments(docs);
      setLoading(false);
    });

    // Fetch members for selection
    const fetchMembers = async () => {
      const snap = await getDocs(collection(db, 'members'));
      setMembers(snap.docs.map(d => ({ memberId: d.id, name: d.data().name })));
    };
    fetchMembers();

    return () => unsubscribe();
  }, []);

  const handleAddInstallment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      await addDoc(collection(db, 'installments'), {
        memberId: formData.memberId,
        amount: Number(formData.amount),
        type: formData.type,
        notes: formData.notes,
        date: serverTimestamp(),
        collectedBy: auth.currentUser.uid
      });
      setIsAddModalOpen(false);
      setFormData({ memberId: '', amount: '', type: 'Weekly', notes: '' });
    } catch (error) {
      console.error('Error adding installment:', error);
      alert('Failed to record payment. Check permissions or Member ID.');
    }
  };

  const filteredInstallments = installments.filter(inst => 
    inst.memberId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">কিস্তি <span className="text-red-600">সংগ্রহ</span></h1>
          <p className="text-slate-500 text-sm font-medium">সদস্যদের থেকে পেমেন্ট ট্র্যাক এবং রেকর্ড করুন।</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition-colors shadow-sm shadow-red-100"
        >
          <Plus size={18} />
          পেমেন্ট রেকর্ড করুন
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search by Member ID..." 
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors">
                <Filter size={14} />
                Filters
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-[11px] uppercase tracking-wider font-bold">
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Member</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Date & Time</th>
                  <th className="px-6 py-4">Frequency</th>
                  <th className="px-6 py-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  [1, 2, 3].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-6 py-8 bg-slate-50/20" />
                    </tr>
                  ))
                ) : filteredInstallments.map((inst) => (
                  <tr key={inst.id} className="data-table-row group">
                    <td className="px-6 py-4">
                      <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <ArrowUpRight size={14} />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 leading-none">#{inst.memberId}</div>
                      <div className="text-[10px] text-slate-400 mt-1 uppercase font-bold">Member Account</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{formatCurrency(inst.amount)}</div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {inst.date?.toDate ? format(inst.date.toDate(), 'PPp') : 'Just now'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide",
                        inst.type === 'Weekly' ? "bg-blue-50 text-blue-600" : "bg-purple-50 text-purple-600"
                      )}>
                        {inst.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400 max-w-[200px] truncate italic">
                      {inst.notes || '---'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && filteredInstallments.length === 0 && (
              <div className="py-20 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 text-slate-300 mb-4">
                  <Wallet size={32} />
                </div>
                <p className="text-slate-500 font-medium">No installment records found.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Record Payment Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
               <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-red-600 text-white">
                <div>
                  <h2 className="text-2xl font-bold">পেমেন্ট রেকর্ড করুন</h2>
                  <p className="text-red-100 text-sm mt-1">সদস্যের কাছ থেকে কিস্তি সংগ্রহ করুন</p>
                </div>
                <button 
                  onClick={() => setIsAddModalOpen(false)} 
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleAddInstallment} className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <User size={14} className="text-red-600" /> সদস্য অ্যাকাউন্ট
                    </label>
                    <select 
                      required
                      className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-red-50/50 focus:border-red-500 transition-all font-bold text-slate-700 appearance-none"
                      value={formData.memberId}
                      onChange={e => setFormData({...formData, memberId: e.target.value})}
                    >
                      <option value="">সদস্য নির্বাচন করুন...</option>
                      {members.map(m => (
                        <option key={m.memberId} value={m.memberId}>{m.memberId} - {m.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <CreditCard size={14} className="text-emerald-600" /> পরিমাণ (টাকা)
                    </label>
                    <input 
                      required
                      type="number" 
                      className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500 transition-all font-bold text-2xl text-emerald-600"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={e => setFormData({...formData, amount: e.target.value})}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 col-span-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">পেমেন্ট চক্র</label>
                      <div className="flex gap-2">
                        {['Weekly', 'Monthly'].map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setFormData({...formData, type: t as any})}
                            className={cn(
                              "flex-1 py-3 px-4 rounded-2xl text-sm font-bold transition-all border-2",
                              formData.type === t 
                                ? "bg-white border-red-600 text-red-600 ring-4 ring-red-50" 
                                : "bg-white border-slate-100 text-slate-400 hover:border-slate-200"
                            )}
                          >
                            {t === 'Weekly' ? 'সাপ্তাহিক' : 'মাসিক'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">অভ্যন্তরীণ নোট (ঐচ্ছিক)</label>
                    <textarea 
                      rows={2}
                      className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-slate-100 focus:border-slate-400 transition-all font-medium resize-none text-slate-600"
                      placeholder="যেমন: নগদে পরিশোধ করা হয়েছে"
                      value={formData.notes}
                      onChange={e => setFormData({...formData, notes: e.target.value})}
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full py-4 text-lg font-bold text-white bg-red-600 rounded-2xl hover:bg-red-700 transition-all shadow-xl shadow-red-100 active:scale-[0.98]"
                  >
                    সংগ্রহ নিশ্চিত করুন
                  </button>
                  <p className="text-center text-[10px] text-slate-400 mt-4 uppercase tracking-widest font-bold">
                    এই অ্যাকশনটি আপনার আইডি-র অধীনে লগ করা হবে
                  </p>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
