import { useState } from 'react';
import { Outlet, NavLink, Link } from 'react-router-dom';
import { Settings, Menu, X, CheckSquare, LayoutDashboard, BookOpen } from 'lucide-react';
import { useUser } from '../context/UserContext';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: CheckSquare, label: 'Tasks', path: '/tasks' },
  { icon: BookOpen, label: 'My Notes', path: '/notes' },
];

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, profile } = useUser();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initials = displayName
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

  return (
    <div className="flex flex-col min-h-screen bg-stone-200 transition-colors">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full h-16 bg-[#1c1917] text-white flex items-center justify-between px-4 lg:px-8 shadow-sm">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2 text-white font-black text-xl tracking-tight">
            <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-[#006D5B] to-[#52C1A3] flex items-center justify-center text-xs">K</div>
            Kanban
          </Link>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `
                  px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2
                  ${isActive ? 'text-white bg-white/10' : 'text-white/70 hover:text-white'}
                `}
              >
                <item.icon size={16} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/profile" className="text-white/70 hover:text-white transition-colors">
            <Settings size={20} />
          </Link>
          <Link to="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity" title={displayName}>
            <div className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold text-xs shadow-inner">
              {initials}
            </div>
          </Link>
          <button className="md:hidden text-white/70 hover:text-white" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={24} />
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 max-w-sm bg-[#1c1917] h-full p-4 flex flex-col shadow-2xl">
            <button className="absolute top-4 right-4 text-white/70 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
              <X size={24} />
            </button>
            <div className="flex items-center gap-2 text-white font-black text-xl tracking-tight mb-8 mt-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-[#006D5B] to-[#52C1A3] flex items-center justify-center text-xs">K</div>
              Kanban
            </div>
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `
                    px-4 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center gap-3
                    ${isActive ? 'text-white bg-white/10' : 'text-white/70 hover:text-white'}
                  `}
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 p-4 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
