import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Phone,
  AlertTriangle,
  Package,
  Map,
  MessageSquare,
  Users,
  Navigation,
  LogIn,
  LogOut,
  UserCircle,
  Search,
  BarChart3,
  Home,
  ChevronDown,
  FileWarning,
  ExternalLink,
} from 'lucide-react';
import { citizenAuthService, CitizenUser } from '../services/citizenAuthService';
import toast from 'react-hot-toast';

interface NavItem {
  path: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
  description?: string;
  accent?: 'danger';
}

const CitizenNavbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [user, setUser] = useState<CitizenUser | null>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const primaryNavItems: NavItem[] = [
    { path: '/citizen', label: 'Home', icon: Home },
    { path: '/citizen/sos', label: 'SOS', icon: AlertTriangle, accent: 'danger' },
    { path: '/citizen/route-watch', label: 'RouteWatch', shortLabel: 'Routes', icon: Navigation },
    { path: '/citizen/relief-tracker', label: 'Relief', icon: Package },
    { path: '/citizen/map', label: 'Map', icon: Map },
    { path: '/missing-persons/search', label: 'Missing', icon: Search },
  ];

  const secondaryNavItems: NavItem[] = [
    {
      path: '/citizen/emergency-contacts',
      label: 'Emergency Contacts',
      icon: Phone,
      description: '117, 119, 110, 108 & district hotlines',
    },
    {
      path: '/citizen/report',
      label: 'Report Incident',
      icon: FileWarning,
      description: 'Submit flood, hazard, or damage reports',
    },
    {
      path: '/citizen/chat',
      label: 'AI Safety Assistant',
      icon: MessageSquare,
      description: '24/7 disaster safety guidance',
    },
    {
      path: '/citizen/volunteer',
      label: 'Volunteer',
      icon: Users,
      description: 'Register to support relief efforts',
    },
    {
      path: 'https://flood-support-analytics.vercel.app/',
      label: 'Flood Analytics',
      icon: BarChart3,
      external: true,
      description: 'External district & urgency insights',
    },
  ];

  const allNavItems: NavItem[] = [...primaryNavItems, ...secondaryNavItems];

  useEffect(() => {
    const currentUser = citizenAuthService.getUser();
    setUser(currentUser);
    setMoreMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const isActive = (path: string) => location.pathname === path;
  const isSecondaryActive = secondaryNavItems.some((item) => !item.external && isActive(item.path));

  const handleLogout = () => {
    citizenAuthService.logout();
    setUser(null);
    toast.success('Logged out successfully');
    navigate('/citizen');
  };

  return (
    <>
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 text-slate-800 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => navigate('/citizen')}
              className="flex items-center space-x-2.5 text-left shrink-0 focus:outline-none group"
            >
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 p-1.5 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                <img
                  src="/favicon.png"
                  alt="ResQ Hub Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap block leading-tight">
                  ResQ Hub
                </span>
                <p className="text-slate-500 text-[10px] sm:text-[11px] leading-tight whitespace-nowrap">
                  Sri Lanka Flood Response
                </p>
              </div>
            </button>

            {/* Desktop Primary Navigation */}
            <nav className="hidden lg:flex items-center gap-1 min-w-0" aria-label="Primary Navigation">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                const isSos = item.accent === 'danger';
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                      active
                        ? isSos
                          ? 'bg-red-50 text-red-700 font-semibold ring-1 ring-red-200'
                          : 'bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200/80'
                        : isSos
                        ? 'text-red-600 hover:bg-red-50'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {/* More Dropdown for secondary routes */}
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((prev) => !prev)}
                  aria-expanded={moreMenuOpen}
                  className={`flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    isSecondaryActive || moreMenuOpen
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span>More</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-150 ${
                      moreMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {moreMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-fadeIn">
                    <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Services &amp; Tools
                    </div>
                    {secondaryNavItems.map((item) => {
                      const Icon = item.icon;
                      if (item.external) {
                        return (
                          <a
                            key={item.path}
                            href={item.path}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setMoreMenuOpen(false)}
                            className="flex items-start gap-3 px-3.5 py-2.5 hover:bg-slate-50 transition-colors"
                          >
                            <div className="mt-0.5 p-1.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1 text-sm font-semibold text-slate-800">
                                <span>{item.label}</span>
                                <ExternalLink className="h-3 w-3 text-slate-400" />
                              </div>
                              {item.description && (
                                <p className="text-xs text-slate-500 truncate">{item.description}</p>
                              )}
                            </div>
                          </a>
                        );
                      }
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            navigate(item.path);
                            setMoreMenuOpen(false);
                          }}
                          className={`w-full flex items-start gap-3 px-3.5 py-2.5 text-left transition-colors ${
                            isActive(item.path) ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div
                            className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                              isActive(item.path)
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-semibold ${
                                isActive(item.path) ? 'text-indigo-700' : 'text-slate-800'
                              }`}
                            >
                              {item.label}
                            </div>
                            {item.description && (
                              <p className="text-xs text-slate-500 truncate">{item.description}</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* User Auth Buttons (Desktop) */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              {user ? (
                <>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 max-w-[140px]">
                    <UserCircle className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span className="text-sm font-medium truncate">{user.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 border border-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/citizen/login')}
                    className="flex items-center gap-1.5 text-slate-700 hover:text-slate-900 hover:bg-slate-100 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/citizen/signup')}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>

            {/* Mobile Right Controls (Auth shortcut + Hamburger Menu) */}
            <div className="flex lg:hidden items-center gap-2">
              {!user ? (
                <button
                  type="button"
                  onClick={() => navigate('/citizen/login')}
                  className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg whitespace-nowrap"
                >
                  Login
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-lg max-w-[110px]"
                >
                  <UserCircle className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span className="truncate">{user.name}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Toggle menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Hamburger Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden pb-4 pt-2 border-t border-slate-200 max-h-[calc(100vh-5rem)] overflow-y-auto animate-fadeIn">
              <div className="grid grid-cols-1 gap-1.5 mt-2">
                {allNavItems.map((item) => {
                  const Icon = item.icon;
                  if (item.external) {
                    return (
                      <a
                        key={item.path}
                        href={item.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-5 w-5 text-indigo-600" />
                          <span className="font-medium text-sm">{item.label}</span>
                        </span>
                        <ExternalLink className="h-4 w-4 text-slate-400" />
                      </a>
                    );
                  }
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                        isActive(item.path)
                          ? 'bg-indigo-50 text-indigo-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          item.accent === 'danger'
                            ? 'text-red-600'
                            : isActive(item.path)
                            ? 'text-indigo-600'
                            : 'text-slate-500'
                        }`}
                      />
                      <span className="font-medium text-sm">{item.label}</span>
                    </button>
                  );
                })}

                {/* Mobile Auth Section */}
                <div className="pt-2 mt-1 border-t border-slate-200 flex flex-col gap-2">
                  {user ? (
                    <>
                      <div className="flex items-center gap-2 px-3.5 py-2.5 bg-indigo-50 rounded-xl text-indigo-900">
                        <UserCircle className="h-5 w-5 text-indigo-600" />
                        <span className="font-semibold text-sm">{user.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleLogout();
                          setMobileMenuOpen(false);
                        }}
                        className="flex items-center justify-center gap-2 border border-slate-300 text-slate-700 px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100 transition-colors"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                      </button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/citizen/login');
                          setMobileMenuOpen(false);
                        }}
                        className="flex items-center justify-center gap-1.5 border border-slate-300 text-slate-700 px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100 transition-colors"
                      >
                        <LogIn className="h-4 w-4" />
                        <span>Login</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/citizen/signup');
                          setMobileMenuOpen(false);
                        }}
                        className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-colors text-center"
                      >
                        Sign Up
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
};

export default CitizenNavbar;
