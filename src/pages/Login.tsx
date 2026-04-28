import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { LayoutDashboard, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function Login() {
  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Temporary: Self-register the first admin if it's the requested email
      // In production, this would be restricted.
      const user = result.user;
      if (user.email === 'opsmymensinghrange@gmail.com') {
        const adminRef = doc(db, 'admins', user.uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          // This will fail unless rules allow it. 
          // I'll update rules to allow this specific email to self-register once.
          await setDoc(adminRef, {
            email: user.email,
            role: 'Owner'
          });
        }
      }
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-100"
      >
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-red-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-red-200">
            <span className="text-white text-3xl font-bold">স</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">সদায় <span className="text-red-600">ময়মনসিংহ</span></h1>
          <p className="text-slate-500 mt-2 font-medium">কো-অপারেটিভ ম্যানেজমেন্ট সিস্টেম</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors font-medium text-slate-700"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            Continue with Google
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={14} />
          Secure Admin Access Only
        </div>
      </motion.div>
    </div>
  );
}
