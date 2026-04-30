import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Edit2, Shield, Lock, Bell, Mail, Smartphone, CheckCircle2, MessageSquare, LogOut, Save, X } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { supabase } from '../lib/supabase';

export default function Profile() {
  const { user, profile, userType, setUserType, refreshProfile } = useUser();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    updates: true
  });

  const activityLogs = [
    { id: 1, action: 'Completed task', target: 'Update Navbar', timestamp: '2 hours ago', icon: CheckCircle2, bg: 'bg-[#52C1A3]', color: 'text-white' },
    { id: 2, action: 'Commented on', target: 'Auth Flow', timestamp: '5 hours ago', icon: MessageSquare, bg: 'bg-[#006D5B]', color: 'text-white' },
    { id: 3, action: 'Changed status of', target: 'Database Schema', timestamp: '1 day ago', icon: Edit2, bg: 'bg-[#F19A5C]', color: 'text-white' },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const startEditing = () => {
    setEditName(profile?.full_name || '');
    setEditUsername(profile?.username || '');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
  };

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: editName, username: editUsername })
      .eq('id', user.id);
    if (!error) {
      await refreshProfile();
      setIsEditing(false);
    } else {
      alert(`Failed to save: ${error.message}`);
    }
    setSaving(false);
  };

  // Derive display name and initials from real profile
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || '';
  const initials = displayName
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '';

  return (
    <div className="max-w-[1000px] mx-auto pb-10">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-[#006D5B]">Profile Settings</h1>
        <p className="text-sm text-stone-500 font-medium mt-1">Manage your account details and preferences.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Profile Card */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 flex flex-col items-center text-center relative">
            {isEditing ? (
              <div className="absolute top-4 right-4 flex gap-2">
                <button onClick={cancelEditing} className="text-stone-400 hover:text-stone-700 transition-colors">
                  <X size={18} />
                </button>
                <button onClick={handleSaveProfile} disabled={saving} className="text-[#006D5B] hover:text-[#006D5B]/80 transition-colors disabled:opacity-50">
                  <Save size={18} />
                </button>
              </div>
            ) : (
              <button className="absolute top-4 right-4 text-stone-400 hover:text-[#006D5B] transition-colors" onClick={startEditing}>
                <Edit2 size={18} />
              </button>
            )}
            
            <div className="relative group mb-4 mt-2">
              <div className="w-24 h-24 rounded-full bg-indigo-500 text-white flex items-center justify-center font-black text-3xl shadow-inner border-4 border-white">
                {initials}
              </div>
              <button className="absolute bottom-0 right-0 p-2 bg-stone-900 text-white rounded-full shadow-lg hover:bg-[#006D5B] transition-colors">
                <Camera size={14} />
              </button>
            </div>
            
            <div className="w-full">
              {isEditing ? (
                <div className="space-y-2 mb-3">
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="Full name"
                    className="text-xl font-black text-stone-800 text-center w-full bg-white border border-stone-300 rounded-xl px-3 py-1 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30"
                    autoFocus
                  />
                  <input
                    type="text"
                    value={editUsername}
                    onChange={e => setEditUsername(e.target.value)}
                    placeholder="Username"
                    className="text-sm text-stone-600 text-center w-full bg-white border border-stone-300 rounded-xl px-3 py-1 outline-none focus:border-[#006D5B] focus:ring-1 focus:ring-[#006D5B]/30"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 mb-1">
                  <h2 className="text-xl font-black text-stone-800">{displayName}</h2>
                </div>
              )}
              
              <p className="text-sm text-stone-500 mb-3">{displayEmail}</p>
              
              <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
                userType === 'student' ? 'bg-[#006D5B]/10 text-[#006D5B]' : 'bg-[#006D5B] text-white'
              }`}>
                {userType}
              </div>
              
              {memberSince && (
                <p className="text-xs font-semibold text-stone-400 mt-6">Member since {memberSince}</p>
              )}
              
              <button 
                onClick={handleLogout}
                className="w-full mt-6 flex items-center justify-center gap-2 py-2 px-4 border border-[#D66567] text-[#D66567] font-bold rounded-xl hover:bg-[#D66567]/5 transition-colors"
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200">
            <h3 className="text-sm font-bold text-[#006D5B] mb-4">Recent Activity</h3>
            <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
              {activityLogs.map(log => (
                <div key={log.id} className="flex gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${log.bg} ${log.color}`}>
                    <log.icon size={14} />
                  </div>
                  <div>
                    <p className="text-sm text-stone-800 leading-tight">
                      <span className="text-stone-500">{log.action}</span> <span className="font-semibold">{log.target}</span>
                    </p>
                    <p className="text-xs text-stone-500 font-medium mt-1">{log.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Settings */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200">
            <h3 className="text-sm font-bold text-[#006D5B] mb-6 flex items-center gap-2">
              <Shield size={18} /> Account Settings
            </h3>
            
            <div className="space-y-6">
              {/* App Mode */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <h4 className="text-sm font-bold text-stone-800">Account Mode</h4>
                  <p className="text-xs text-stone-500 font-medium mt-1">Switch between student and professional features.</p>
                </div>
                <div className="flex bg-white border border-stone-200 p-1 rounded-xl">
                  <button
                    onClick={() => setUserType('student')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      userType === 'student' ? 'bg-[#006D5B] text-white shadow-sm' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    onClick={() => setUserType('professional')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      userType === 'professional' ? 'bg-[#006D5B] text-white shadow-sm' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    Professional
                  </button>
                </div>
              </div>
              
              <div className="w-full h-px bg-stone-200" />

              {/* Password */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <h4 className="text-sm font-bold text-stone-800">Password</h4>
                  <p className="text-xs text-stone-500 font-medium mt-1">Update your account password.</p>
                </div>
                <button className="flex items-center gap-2 text-sm font-semibold text-[#006D5B] border border-[#006D5B] hover:bg-[#006D5B]/10 px-4 py-2 rounded-xl transition-colors">
                  <Lock size={16} /> Change
                </button>
              </div>

              <div className="w-full h-px bg-stone-200" />

              {/* Logout Action in Settings */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <h4 className="text-sm font-bold text-[#D66567]">Logout from Account</h4>
                  <p className="text-xs text-stone-500 font-medium mt-1">End your current session and exit.</p>
                </div>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-sm font-bold text-white bg-[#D66567] hover:bg-[#D66567]/90 px-5 py-2.5 rounded-xl transition-colors shadow-sm"
                >
                  <LogOut size={16} /> Logout
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200">
            <h3 className="text-sm font-bold text-[#006D5B] mb-6 flex items-center gap-2">
              <Bell size={18} /> Notifications
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <div className="flex items-start gap-3">
                  <div className="bg-[#006D5B]/10 p-2 rounded-lg text-[#006D5B] mt-0.5">
                    <Mail size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-stone-800">Email Notifications</h4>
                    <p className="text-xs text-stone-500 font-medium mt-1">Receive daily summaries and important updates.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setNotifications(prev => ({...prev, email: !prev.email}))}
                  className={`w-11 h-6 rounded-full transition-colors relative ${notifications.email ? 'bg-[#006D5B]' : 'bg-stone-300'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${notifications.email ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
              
              <div className="w-full h-px bg-stone-200" />

              <div className="flex items-center justify-between py-2">
                <div className="flex items-start gap-3">
                  <div className="bg-[#006D5B]/10 p-2 rounded-lg text-[#006D5B] mt-0.5">
                    <Smartphone size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-stone-800">Push Notifications</h4>
                    <p className="text-xs text-stone-500 font-medium mt-1">Get instantly notified when someone assigns you a task.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setNotifications(prev => ({...prev, push: !prev.push}))}
                  className={`w-11 h-6 rounded-full transition-colors relative ${notifications.push ? 'bg-[#006D5B]' : 'bg-stone-300'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${notifications.push ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
              
              <div className="w-full h-px bg-stone-200" />

              <div className="flex items-center justify-between py-2">
                <div className="flex items-start gap-3">
                  <div className="bg-[#006D5B]/10 p-2 rounded-lg text-[#006D5B] mt-0.5">
                    <Bell size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-stone-800">Product Updates</h4>
                    <p className="text-xs text-stone-500 font-medium mt-1">Receive news about new features and improvements.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setNotifications(prev => ({...prev, updates: !prev.updates}))}
                  className={`w-11 h-6 rounded-full transition-colors relative ${notifications.updates ? 'bg-[#006D5B]' : 'bg-stone-300'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${notifications.updates ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
