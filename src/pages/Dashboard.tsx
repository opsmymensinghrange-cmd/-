import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, getDocs, Timestamp } from 'firebase/firestore';
import { 
  Users, 
  Wallet, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  Plus,
  Search
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { formatCurrency } from '../lib/utils';
import { format, subDays, startOfDay } from 'date-fns';
import { motion } from 'motion/react';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalCollected: 0,
    thisWeek: 0,
    membersGrowth: 0
  });
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time listener for installments
    const installmentsQuery = query(
      collection(db, 'installments'),
      orderBy('date', 'desc'),
      limit(5)
    );

    const unsubscribePayments = onSnapshot(installmentsQuery, (snapshot) => {
      const payments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: (doc.data().date as Timestamp).toDate()
      }));
      setRecentPayments(payments);
    });

    // Fetch aggregates
    const fetchAggregates = async () => {
      try {
        const membersSnap = await getDocs(collection(db, 'members'));
        const installmentsSnap = await getDocs(collection(db, 'installments'));
        
        let total = 0;
        let weekTotal = 0;
        const weekAgo = subDays(new Date(), 7);
        
        const dailyDataMap = new Map();
        // Initialize last 7 days
        for (let i = 6; i >= 0; i--) {
          const date = format(subDays(new Date(), i), 'MMM dd');
          dailyDataMap.set(date, 0);
        }

        installmentsSnap.forEach(doc => {
          const data = doc.data();
          const amount = data.amount || 0;
          const date = (data.date as Timestamp).toDate();
          
          total += amount;
          if (date > weekAgo) {
            weekTotal += amount;
          }

          const dateKey = format(date, 'MMM dd');
          if (dailyDataMap.has(dateKey)) {
            dailyDataMap.set(dateKey, dailyDataMap.get(dateKey) + amount);
          }
        });

        const chart = Array.from(dailyDataMap.entries()).map(([name, value]) => ({ name, value }));
        
        setStats({
          totalMembers: membersSnap.size,
          totalCollected: total,
          thisWeek: weekTotal,
          membersGrowth: 12 // Placeholder
        });
        setChartData(chart);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      }
    };

    fetchAggregates();
    return () => unsubscribePayments();
  }, []);

  const statCards = [
    { 
      label: 'Total Members', 
      value: stats.totalMembers, 
      icon: Users, 
      color: 'blue',
      change: '+4 this month',
      isUp: true
    },
    { 
      label: 'Total Collected', 
      value: formatCurrency(stats.totalCollected), 
      icon: Wallet, 
      color: 'emerald',
      change: '+12% from last week',
      isUp: true
    },
    { 
      label: 'This Week', 
      value: formatCurrency(stats.thisWeek), 
      icon: TrendingUp, 
      color: 'indigo',
      change: '-2k from prev week',
      isUp: false
    },
  ];

  if (loading) return (
    <div className="space-y-8 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 bg-white rounded-2xl border border-slate-100" />
        ))}
      </div>
      <div className="h-96 bg-white rounded-2xl border border-slate-100" />
    </div>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">ড্যাশবোর্ড <span className="text-red-600">ওভারভিউ</span></h1>
          <p className="text-slate-500 text-sm font-medium">সদায় ময়মনসিংহ ম্যানেজমেন্ট সিস্টেমে আপনাকে স্বাগতম।</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
            <Search size={18} />
            খুঁজুন
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition-colors shadow-sm shadow-red-100">
            <Plus size={18} />
            নতুন সদস্য
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="editorial-card p-6 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-start justify-between">
              <div className={cn(
                "p-3 rounded-xl",
                stat.color === 'blue' ? "bg-red-50 text-red-600" :
                stat.color === 'emerald' ? "bg-emerald-50 text-emerald-600" :
                "bg-slate-50 text-slate-600"
              )}>
                <stat.icon size={24} />
              </div>
              <div className={cn(
                "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full",
                stat.isUp ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              )}>
                {stat.isUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {stat.change}
              </div>
            </div>
            <div className="mt-4">
              <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 editorial-card p-6">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-slate-800 text-lg">সংগ্রহের ট্রেন্ড</h3>
            <select className="text-xs font-bold border-none bg-slate-50 rounded-lg px-2 py-1 focus:ring-0">
              <option>গত ৭ দিন</option>
              <option>গত ৩০ দিন</option>
            </select>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    borderRadius: '12px', 
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    fontWeight: 700
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#dc2626" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="editorial-card p-6">
          <h3 className="font-bold text-slate-800 text-lg mb-6">সাম্প্রতিক পেমেন্ট</h3>
          <div className="space-y-6">
            {recentPayments.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">কোন পেমেন্ট নেই।</p>
            ) : recentPayments.map((payment, i) => (
              <div key={payment.id} className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-red-600 shrink-0">
                  <Wallet size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">সদস্য {payment.memberId}</p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">{format(payment.date, 'MMM dd, h:mm a')}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">{formatCurrency(payment.amount)}</p>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-red-600 bg-red-50 px-1.5 rounded-md inline-block">
                    {payment.type}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-8 py-3 text-sm font-bold text-red-600 bg-red-50 rounded-xl hover:bg-red-100 transition-colors">
            সব পেমেন্ট দেখুন
          </button>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
