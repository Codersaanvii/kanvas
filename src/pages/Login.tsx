import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Apple, GraduationCap, Briefcase, CheckCircle2 } from 'lucide-react';
import { useUser } from '../context/UserContext';
import type { UserType } from '../lib/constants';

export default function Login() {
  const [tab, setTab] = useState<'signin' | 'signup'>('signup');
  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState<UserType | null>(null);

  const { setUserType } = useUser();
  const navigate = useNavigate();

  const handleSignin = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/dashboard');
  };

  const handleSignupStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupStep(2);
  };

  const handleSignupComplete = async () => {
    if (selectedType) {
      await setUserType(selectedType);
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-stone-200 flex flex-col items-center justify-center p-4 transition-colors">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8 border border-stone-200 transition-colors">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-2 text-stone-900 font-black text-2xl tracking-tight">
            <div className="w-8 h-8 rounded-md bg-[#006D5B] flex items-center justify-center text-white text-sm">K</div>
            Kanban
          </div>
        </div>

        {tab === 'signin' ? (
          <form onSubmit={handleSignin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 transition-colors placeholder-stone-400 text-stone-800"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                required
                className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 transition-colors placeholder-stone-400 text-stone-800"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#006D5B] hover:bg-[#3A8F7B] text-white font-semibold py-3 rounded-xl transition-colors mt-2 shadow-sm"
            >
              Sign In
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-stone-200"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-2 text-stone-500 font-semibold uppercase">Or continue with</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-stone-200 rounded-xl text-sm font-semibold text-stone-900 hover:bg-[#006D5B]/5 transition-colors"
              >
                <div className="w-5 h-5 bg-stone-100 rounded flex items-center justify-center text-xs font-bold text-blue-600">G</div>
                Google
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-stone-200 rounded-xl text-sm font-semibold text-stone-900 hover:bg-[#006D5B]/5 transition-colors"
              >
                <Apple size={20} className="" />
                Apple
              </button>
            </div>

            <p className="text-center text-sm text-stone-500 mt-6 pt-2">
              Don't have an account?{' '}
              <button type="button" onClick={() => setTab('signup')} className="text-[#006D5B] font-bold hover:underline">
                Sign up
              </button>
            </p>
          </form>
        ) : signupStep === 1 ? (
          <form onSubmit={handleSignupStep1} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 transition-colors placeholder-stone-400 text-stone-800"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 transition-colors placeholder-stone-400 text-stone-800"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                required
                className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30 transition-colors placeholder-stone-400 text-stone-800"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#006D5B] hover:bg-[#3A8F7B] text-white font-semibold py-3 rounded-xl transition-colors mt-2 shadow-sm"
            >
              Continue
            </button>

            <p className="text-center text-sm text-stone-500 mt-4 pt-2">
              Already have an account?{' '}
              <button type="button" onClick={() => setTab('signin')} className="text-[#006D5B] font-bold hover:underline">
                Sign in
              </button>
            </p>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-lg font-bold text-stone-800 mb-1">I am a...</h2>
              <p className="text-sm text-stone-500">Select how you'll be using Kanban</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedType('student')}
                className={`relative p-4 rounded-xl border-2 text-left transition-all ${selectedType === 'student'
                    ? 'border-[#006D5B] bg-[#006D5B]/5 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
              >
                {selectedType === 'student' && (
                  <div className="absolute top-2 right-2 text-[#006D5B]">
                    <CheckCircle2 size={16} />
                  </div>
                )}
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${selectedType === 'student' ? 'bg-[#006D5B] text-white' : 'bg-stone-100 text-stone-600'}`}>
                  <GraduationCap size={20} />
                </div>
                <h3 className={`font-bold text-sm mb-1 ${selectedType === 'student' ? 'text-[#006D5B]' : 'text-stone-800'}`}>Student</h3>
                <p className="text-[10px] text-stone-500 leading-tight">Track assignments, exams and study sessions</p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedType('professional')}
                className={`relative p-4 rounded-xl border-2 text-left transition-all ${selectedType === 'professional'
                    ? 'border-[#006D5B] bg-[#006D5B]/5 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
              >
                {selectedType === 'professional' && (
                  <div className="absolute top-2 right-2 text-[#006D5B]">
                    <CheckCircle2 size={16} />
                  </div>
                )}
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${selectedType === 'professional' ? 'bg-[#006D5B] text-white' : 'bg-stone-100 text-stone-600'}`}>
                  <Briefcase size={20} />
                </div>
                <h3 className={`font-bold text-sm mb-1 ${selectedType === 'professional' ? 'text-[#006D5B]' : 'text-stone-800'}`}>Professional</h3>
                <p className="text-[10px] text-stone-500 leading-tight">Manage projects, meetings and team deadlines</p>
              </button>
            </div>

            {selectedType && (
              <button
                onClick={handleSignupComplete}
                className="w-full bg-[#006D5B] hover:bg-[#3A8F7B] text-white font-semibold py-3 rounded-xl transition-colors shadow-sm animate-fade-slide-up"
              >
                Get Started
              </button>
            )}

            <button
              onClick={() => setSignupStep(1)}
              className="w-full text-center text-sm font-semibold text-stone-500 hover:text-stone-800 pt-2"
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
