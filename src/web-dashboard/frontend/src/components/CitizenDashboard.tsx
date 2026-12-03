import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Droplets,
  Wind,
  Archive,
  ExternalLink,
  X,
  PhoneCall,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import axios from 'axios';
import CitizenNavbar from './CitizenNavbar';
import CitizenSOSDashboard from './CitizenSOSDashboard';
import Footer from './Footer';
import { citizenAuthService } from '../services/citizenAuthService';

interface Location {
  lat: number;
  lng: number;
}

interface Weather {
  temperature: string;
  condition: string;
  humidity: string;
  windSpeed: string;
}

interface Alert {
  _id: string;
  type: string;
  location: string;
  severity: string;
  timestamp: string;
  message: string;
}

interface DisasterGuideItem {
  id: string;
  title: string;
  icon: string;
  summary: string;
  tips: string[];
}

const DISASTER_GUIDES: DisasterGuideItem[] = [
  {
    id: 'floods',
    title: 'Floods',
    icon: '/icons/flood.png',
    summary: 'Flash flood & river basin safety guidance for Sri Lanka.',
    tips: [
      'Move immediately to higher ground if water rises near your home.',
      'Never walk, swim, or drive through moving floodwater.',
      'Turn off main electricity and gas valves before evacuating.',
      'Keep drinking water, medicines, and NIC/documents in a waterproof bag.',
    ],
  },
  {
    id: 'landslide',
    title: 'Landslide',
    icon: '/icons/landslide.png',
    summary: 'Hill-country slope failure & early warning signs.',
    tips: [
      'Watch for sudden muddy water springs, cracks in walls, or leaning trees.',
      'Evacuate immediately if NBRO issues a Level 2 or Level 3 warning.',
      'Stay awake and alert during continuous heavy overnight rainfall.',
    ],
  },
  {
    id: 'cyclone',
    title: 'Cyclone',
    icon: '/icons/cyclone.png',
    summary: 'Coastal & monsoon cyclone preparedness checklist.',
    tips: [
      'Secure loose roofing sheets, outdoor items, and trim weak branches.',
      'Charge phones and power banks before power outages occur.',
      'Stay indoors away from windows until official all-clear is issued.',
    ],
  },
  {
    id: 'storm',
    title: 'Strong Winds',
    icon: '/icons/storm.png',
    summary: 'Lightning, squall, and fallen-line precautions.',
    tips: [
      'Avoid sheltering under tall trees or metal structures during lightning.',
      'Keep clear of downed power lines and report them to CEB/LECO (1987).',
      'Delay small-boat fishing or coastal travel during rough sea advisories.',
    ],
  },
  {
    id: 'tsunami',
    title: 'Tsunami',
    icon: '/icons/tsunami.png',
    summary: 'Coastal evacuation & high-ground response protocol.',
    tips: [
      'If you feel strong coastal shaking or see sudden sea recession, move inland.',
      'Head to elevated ground or a vertical evacuation shelter at least 2 km inland.',
      'Wait for DMC confirmation before returning to coastal zones.',
    ],
  },
  {
    id: 'fire',
    title: 'Fire',
    icon: '/icons/fire.png',
    summary: 'Household & dry-season fire emergency actions.',
    tips: [
      'Call 110 (Fire & Rescue) immediately and alert nearby residents.',
      'Stay low under smoke and use wet cloth over your nose and mouth.',
      'Never use elevators during a building fire; use stairwells.',
    ],
  },
];

const CitizenDashboard: React.FC = () => {
  const navigate = useNavigate();
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
  const [location, setLocation] = useState<Location | null>(null);
  const [locationName, setLocationName] = useState<string>('Getting location...');
  const [weather, setWeather] = useState<Weather | null>(null);
  const [riskStatus, setRiskStatus] = useState<string>('Low');
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshingLocation, setRefreshingLocation] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState<DisasterGuideItem | null>(null);
  const [showPortfolioToast, setShowPortfolioToast] = useState(true);

  const formatAddressLabel = (
    address?: Record<string, string>,
    displayName?: string
  ): string => {
    const locationParts: string[] = [];
    if (address) {
      if (address.road) locationParts.push(address.road);
      else if (address.suburb) locationParts.push(address.suburb);
      else if (address.neighbourhood) locationParts.push(address.neighbourhood);

      if (address.city) locationParts.push(address.city);
      else if (address.town) locationParts.push(address.town);
      else if (address.village) locationParts.push(address.village);

      if (address.state_district) locationParts.push(address.state_district);
      else if (address.county) locationParts.push(address.county);
    }

    if (locationParts.length > 0) {
      return locationParts.slice(0, 3).join(', ');
    }
    if (displayName) {
      const parts = displayName.split(',').map((p: string) => p.trim());
      return parts
        .filter((p: string) => p && !p.match(/^\d+$/) && p !== 'Sri Lanka')
        .slice(0, 3)
        .join(', ');
    }
    return '';
  };

  const getCurrentLocation = useCallback(() => {
    setRefreshingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setRefreshingLocation(false);
        },
        (error) => {
          console.error('Location error:', error);
          setLocation({ lat: 6.9271, lng: 79.8612 });
          setLocationName('Colombo, Sri Lanka (Default)');
          setRefreshingLocation(false);
        }
      );
    } else {
      setLocation({ lat: 6.9271, lng: 79.8612 });
      setLocationName('Colombo, Sri Lanka (Default)');
      setRefreshingLocation(false);
    }
  }, []);

  const reverseGeocode = useCallback(async (coords: Location) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 8000);

      const directResponse = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&addressdetails=1`,
        {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'ResQ-Disaster-Platform/1.0',
          },
        }
      );

      clearTimeout(timeoutId);

      if (directResponse.ok) {
        const data = await directResponse.json();
        if (data.display_name) {
          setLocationName(formatAddressLabel(data.address, data.display_name));
          return;
        }
      }
    } catch (directError: unknown) {
      if (!(directError instanceof Error && directError.name === 'AbortError')) {
        console.log('Direct geocoding failed, trying backend proxy...', directError);
      }
    }

    try {
      const response = await axios.get(`${API_BASE_URL}/api/geocode/reverse`, {
        params: {
          lat: coords.lat,
          lon: coords.lng,
        },
        timeout: 12000,
      });

      if (response.data.success && response.data.data?.display_name) {
        setLocationName(
          formatAddressLabel(response.data.data.address, response.data.data.display_name)
        );
        return;
      }
    } catch (error: unknown) {
      console.error('Backend proxy also failed:', error);
    }

    setLocationName(`${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
  }, [API_BASE_URL]);

  const fetchWeather = useCallback(async (coords: Location) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/public/weather`, {
        params: {
          lat: coords.lat,
          lng: coords.lng,
        },
      });

      if (response.data.success) {
        setWeather(response.data.data);
      }
    } catch (error) {
      console.error('Weather fetch error:', error);
      setWeather({
        temperature: '28°C',
        condition: 'Partly Cloudy',
        humidity: '75%',
        windSpeed: '12 km/h',
      });
    }
  }, [API_BASE_URL]);

  const fetchRiskStatus = useCallback(async (coords: Location) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/public/risk-assessment`, {
        params: {
          lat: coords.lat,
          lng: coords.lng,
        },
      });

      if (response.data.success) {
        setRiskStatus(response.data.data.risk_level);
      }
    } catch (error) {
      console.error('Risk assessment error:', error);
      setRiskStatus('Low');
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  const fetchRecentAlerts = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/public/recent-alerts`);

      if (response.data.success) {
        setRecentAlerts(response.data.data.slice(0, 5));
      }
    } catch (error) {
      console.error('Alerts fetch error:', error);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    getCurrentLocation();
    fetchRecentAlerts();

    const alertInterval = setInterval(() => {
      fetchRecentAlerts();
    }, 300000);

    return () => clearInterval(alertInterval);
  }, [getCurrentLocation, fetchRecentAlerts]);

  useEffect(() => {
    if (location) {
      fetchWeather(location);
      fetchRiskStatus(location);
      reverseGeocode(location);
    }
  }, [location, fetchWeather, fetchRiskStatus, reverseGeocode]);

  const getSeverityBadge = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return 'text-red-700 bg-red-100 ring-1 ring-red-200';
      case 'high':
        return 'text-orange-700 bg-orange-100 ring-1 ring-orange-200';
      case 'medium':
        return 'text-amber-700 bg-amber-100 ring-1 ring-amber-200';
      default:
        return 'text-blue-700 bg-blue-100 ring-1 ring-blue-200';
    }
  };

  const normalizedRisk = riskStatus.toLowerCase();
  const riskKey = normalizedRisk === 'high' ? 'highRisk' : normalizedRisk === 'medium' ? 'mediumRisk' : 'lowRisk';

  const riskConfig =
    normalizedRisk === 'high'
      ? {
        cardBg: 'bg-gradient-to-br from-rose-50 via-white to-red-50/80 border-rose-200/80',
        badgeBg: 'bg-red-500 text-white shadow-red-500/20',
        badgeLabel: 'High Risk ⚠️',
        headline: 'High risk detected. Please take necessary precautions!',
        subtext: 'Follow DMC advisories and keep your emergency kit ready.',
      }
      : normalizedRisk === 'medium'
        ? {
          cardBg: 'bg-gradient-to-br from-amber-50 via-white to-orange-50/70 border-amber-200/80',
          badgeBg: 'bg-amber-500 text-white shadow-amber-500/20',
          badgeLabel: 'Caution ⚡',
          headline: 'Some conditions need attention. Stay cautious!',
          subtext: 'Monitor local flood water levels and road advisories.',
        }
        : {
          cardBg: 'bg-gradient-to-br from-emerald-50/80 via-white to-indigo-50/50 border-slate-200/90',
          badgeBg: 'bg-emerald-500 text-white shadow-emerald-500/20',
          badgeLabel: 'Normal 😊',
          headline: 'Everything looks normal. Have a great day!',
          subtext: 'No immediate flood hazards detected near your location.',
        };

  const quickActions = [
    {
      title: 'Emergency',
      subtitle: '117, 119, 110 & DDMCU',
      icon: '/icons/emergency-call.png',
      path: '/citizen/emergency-contacts',
      iconBg: 'bg-rose-50',
      borderHover: 'hover:border-rose-200',
    },
    {
      title: 'LankaRoute',
      subtitle: 'Road closures & safe routes',
      icon: '/icons/map-route.png',
      path: '/citizen/route-watch',
      iconBg: 'bg-blue-50',
      borderHover: 'hover:border-blue-200',
      badge: 'NEW',
    },
    {
      title: 'SOS Signal',
      subtitle: 'Send distress beacon',
      icon: '/icons/sos.png',
      path: '/citizen/sos',
      iconBg: 'bg-red-50',
      borderHover: 'hover:border-red-300',
      highlight: true,
    },
    {
      title: 'Relief Hub',
      subtitle: 'Find aid or volunteer',
      icon: '/icons/relief.png',
      path: '/citizen/relief-tracker',
      iconBg: 'bg-violet-50',
      borderHover: 'hover:border-violet-200',
    },
    {
      title: 'Missing Persons',
      subtitle: 'Search or report missing',
      icon: '/icons/search-user.png',
      path: '/missing-persons/search',
      iconBg: 'bg-amber-50',
      borderHover: 'hover:border-amber-200',
    },
    {
      title: 'Disaster Map',
      subtitle: 'Live flood & relief map',
      icon: '/icons/flood.png',
      path: '/citizen/map',
      iconBg: 'bg-sky-50',
      borderHover: 'hover:border-sky-200',
      mobileOnly: true,
    },
  ];

  const emergencyHotlines = [
    { number: '117', label: 'Disaster Mgmt', sub: 'DMC Hotline', color: 'text-red-600', bg: 'bg-red-50', border: 'hover:border-red-200' },
    { number: '119', label: 'Police', sub: 'Emergency', color: 'text-blue-600', bg: 'bg-blue-50', border: 'hover:border-blue-200' },
    { number: '110', label: 'Fire & Rescue', sub: 'Fire Brigade', color: 'text-orange-600', bg: 'bg-orange-50', border: 'hover:border-orange-200' },
    { number: '108', label: 'Ambulance', sub: 'Suwa Seriya', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'hover:border-emerald-200' },
  ];

  return (
    <div className="min-h-screen bg-slate-50/80 flex flex-col">
      <CitizenNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-12 space-y-6">
        {/* Hero Status Card — Clean Layout Inspired by Mobile Safety UI */}
        <section
          aria-label="Current Risk Overview"
          className={`rounded-3xl shadow-sm border p-5 sm:p-7 relative overflow-hidden ${riskConfig.cardBg}`}
        >
          {/* Subtle decorative blobs */}
          <div className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-indigo-100/40 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 w-48 h-48 rounded-full bg-emerald-100/40 blur-2xl" />

          <div className="relative z-10 space-y-5">
            {/* Top Timestamp */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Update •{' '}
                {new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}{' '}
                {new Date().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-white/80 border border-slate-200/80 px-2.5 py-1 rounded-full">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                DMC Risk Monitor
              </span>
            </div>

            {/* Headline + Seamless Family Cutout Illustration */}
            {loading ? (
              <div className="py-6 flex items-center gap-3 text-slate-500 text-sm">
                <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                <span>Calculating local flood &amp; weather risk...</span>
              </div>
            ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-8">
                  <div className="flex-1 text-center sm:text-left">
                      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">
                        {riskConfig.headline}
                      </h1>
                        <p className="text-sm sm:text-base text-slate-600 mt-2.5 max-w-xl">
                          {riskConfig.subtext}
                        </p>

                        {/* Desktop Hero Actions & Coverage Stats (Mobile keeps compact layout) */}
                        <div className="hidden lg:flex flex-wrap items-center gap-2.5 mt-5">
                          <button
                            type="button"
                            onClick={() => navigate('/citizen/sos')}
                            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all"
                          >
                            <AlertTriangle className="h-4 w-4" />
                            <span>Send SOS</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/citizen/route-watch')}
                            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all"
                          >
                            <span>Check Safe Routes</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/citizen/map')}
                            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all"
                          >
                            <span>View Risk Map</span>
                          </button>
                        </div>

                        <div className="hidden lg:flex items-center gap-6 mt-5 pt-4 border-t border-slate-200/70 text-xs text-slate-600">
                          <div>
                            <span className="font-extrabold text-slate-900 text-sm">39</span>{' '}
                            <span>DMC Gauging Stations</span>
                          </div>
                          <div className="h-3.5 w-px bg-slate-300" />
                          <div>
                            <span className="font-extrabold text-slate-900 text-sm">25</span>{' '}
                            <span>Districts Covered</span>
                          </div>
                          <div className="h-3.5 w-px bg-slate-300" />
                          <div>
                            <span className="font-extrabold text-slate-900 text-sm">24/7</span>{' '}
                            <span>AI Safety Guidance</span>
                          </div>
                        </div>
                      </div>

                        <div className="relative w-52 sm:w-60 lg:w-80 shrink-0 flex justify-center">
                          <div className="hidden lg:block absolute inset-4 rounded-full bg-gradient-to-tr from-emerald-100/80 via-indigo-100/60 to-sky-50/70 blur-2xl -z-10" />
                          <picture>
                            <source
                              srcSet={`/images/${riskKey}-400.webp 400w, /images/${riskKey}-800.webp 800w`}
                              sizes="(max-width: 640px) 208px, (max-width: 1024px) 240px, 320px"
                              type="image/webp"
                            />
                            <img
                              src={`/images/${riskKey}.png`}
                              alt={`${riskStatus} Risk Family Illustration`}
                              className="w-full h-auto object-contain drop-shadow-sm select-none"
                              loading="eager"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </picture>
                        </div>
                      </div>
            )}

                      {/* Integrated Location Pill + Status Badge + Compact Weather Strip (Inspo: 3rd image) */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
                        {/* Location Pill */}
                        <div className="md:col-span-5 bg-indigo-100/80 border border-indigo-200/70 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="p-1.5 rounded-xl bg-white text-indigo-600 shadow-sm shrink-0">
                              <MapPin className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700/80">
                                Your Location
                              </p>
                              <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {location ? locationName || 'Location Unknown' : 'Getting location...'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={getCurrentLocation}
                            disabled={refreshingLocation}
                            className="bg-white hover:bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-xl shadow-sm border border-indigo-100 transition-colors shrink-0 flex items-center gap-1"
                          >
                            <RefreshCw className={`h-3 w-3 ${refreshingLocation ? 'animate-spin' : ''}`} />
                            <span>Update</span>
                          </button>
                        </div>

                        {/* Compact Weather Pill */}
                        <div className="md:col-span-4 bg-white/90 border border-slate-200/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src="/icons/storm.png"
                              alt="Weather"
                              className="h-8 w-8 object-contain shrink-0"
                            />
                            <div>
                              <p className="text-base font-extrabold text-slate-900 leading-none">
                                {weather ? weather.temperature : '--'}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {weather ? weather.condition : 'Loading weather...'}
                              </p>
                            </div>
                          </div>
                          {weather && (
                            <div className="flex items-center gap-3 text-xs text-slate-600">
                              <span className="flex items-center gap-1" title="Humidity">
                                <Droplets className="h-3.5 w-3.5 text-sky-500" />
                                {weather.humidity}
                              </span>
                              <span className="flex items-center gap-1" title="Wind Speed">
                                <Wind className="h-3.5 w-3.5 text-slate-400" />
                                {weather.windSpeed}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Risk Status Pill */}
                        <div className="md:col-span-3 flex items-stretch">
                          <div
                            className={`w-full rounded-2xl px-4 py-2.5 flex items-center justify-center gap-2 font-bold text-sm sm:text-base shadow-sm ${riskConfig.badgeBg}`}
                          >
                            <span>{riskConfig.badgeLabel}</span>
                          </div>
                        </div>
                      </div>
                  </div>
                </section>

                {/* Recent Alerts — Directly after the Hero Status Card */}
                <section
                  aria-label="Recent Alerts"
                  className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900">Recent Alerts</h2>
                    {recentAlerts.length > 0 && recentAlerts[0].timestamp && (
                      <span className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                        Last DMC Update: {new Date(recentAlerts[0].timestamp).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {recentAlerts.length > 0 ? (
                    <div className="space-y-3">
                      {recentAlerts.map((alert) => (
                        <div
                          key={alert._id}
                          className="border-l-4 border-amber-500 bg-amber-50/70 p-4 rounded-xl flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getSeverityBadge(
                                  alert.severity
                                )}`}
                              >
                                {alert.severity}
                              </span>
                              <span className="text-sm font-semibold text-slate-800">{alert.type}</span>
                            </div>
                            <p className="text-sm text-slate-700 mb-1">{alert.message}</p>
                            <p className="text-xs text-slate-500">{alert.location}</p>
                          </div>
                          <img
                            src="/icons/warning.png"
                            alt="Alert"
                            className="h-9 w-9 object-contain shrink-0"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between gap-3">
                      <p className="text-sm text-slate-500">No recent alerts</p>
                      <img
                        src="/icons/warning.png"
                        alt="No alerts"
                        className="h-8 w-8 object-contain opacity-60"
                      />
                    </div>
                  )}
                </section>

                {/* Emergency Quick Actions — Clean Flaticon Cards */}
                <section aria-label="Quick Emergency Actions">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">Quick Actions</h2>
                      <p className="text-xs text-slate-500">Immediate response tools &amp; citizen services</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/citizen/chat')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>AI Safety Assistant</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                    {quickActions.map((action) => (
                      <button
                        key={action.path}
                        type="button"
                        onClick={() => navigate(action.path)}
                        className={`group relative bg-white rounded-2xl p-4 border shadow-sm hover:shadow-md transition-all duration-200 text-left flex flex-col justify-between ${action.mobileOnly ? 'lg:hidden' : ''
                          } ${action.highlight
                            ? 'border-red-200 ring-1 ring-red-100'
                            : 'border-slate-200/80'
                          } ${action.borderHover}`}
                      >
                        {action.badge && (
                          <span className="absolute top-3 right-3 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {action.badge}
                          </span>
                        )}
                        <div
                          className={`w-12 h-12 rounded-2xl ${action.iconBg} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}
                        >
                          <img
                            src={action.icon}
                            alt={action.title}
                            className="h-8 w-8 object-contain"
                          />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center justify-between">
                            <span>{action.title}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-600 transition-all" />
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{action.subtitle}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Disaster Preparedness Guide — Directly Inspired by 3rd Image */}
                <section aria-label="Disaster Guide">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">Disaster Guide</h2>
                      <p className="text-xs text-slate-500">Tap any hazard for quick Sri Lanka safety steps</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {DISASTER_GUIDES.map((guide) => (
                      <button
                        key={guide.id}
                        type="button"
                        onClick={() => setSelectedGuide(guide)}
                        className="bg-white hover:bg-indigo-50/40 border border-slate-200/80 hover:border-indigo-200 rounded-2xl p-3.5 sm:p-4 shadow-sm hover:shadow transition-all flex flex-col items-center text-center group"
                      >
                        <div className="h-12 w-12 sm:h-14 sm:w-14 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                          <img
                            src={guide.icon}
                            alt={guide.title}
                            className="h-11 w-11 sm:h-12 sm:w-12 object-contain"
                          />
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-slate-800">
                          {guide.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* SOS Operations & Flood Analytics — Clean Split Row */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-5" aria-label="Operations and Analytics">
                  {/* SOS Emergency Operations */}
                  <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full mb-2">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>SOS Emergency Services</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">
                          Distress Dispatch &amp; Rescue Tracking
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                          Submit geolocated distress requests or monitor active rescue markers.
                        </p>
                      </div>
                      <img
                        src="/icons/sos.png"
                        alt="SOS Beacon"
                        className="h-11 w-11 object-contain shrink-0"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => navigate('/citizen/submit-sos')}
                        className="bg-red-600 hover:bg-red-700 text-white px-4 py-3.5 rounded-2xl shadow-sm transition-all flex items-center justify-between font-semibold text-sm"
                      >
                        <span>Submit Emergency Request</span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/citizen/sos-tracker')}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-3.5 rounded-2xl shadow-sm transition-all flex items-center justify-between font-semibold text-sm"
                      >
                        <span>Track SOS on Map</span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                    </div>
                  </div>

                  {/* Flood Analytics Platform */}
                  <div className="lg:col-span-6 bg-gradient-to-br from-indigo-600 to-violet-700 text-white rounded-3xl shadow-sm p-5 sm:p-6 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/15 text-indigo-50 px-2.5 py-1 rounded-full mb-2">
                          District Insights &amp; KMeans Clustering
                        </span>
                        <h3 className="text-lg font-bold">Flood Analytics Dashboard</h3>
                        <p className="text-xs sm:text-sm text-indigo-100 mt-1">
                          District-level demand matrices, urgency heatmaps, and AI clustering insights from the flood response.
                        </p>
                      </div>
                      <div className="p-2 rounded-2xl bg-white/95 shrink-0">
                        <img
                          src="/icons/analytics.png"
                          alt="Analytics"
                          className="h-9 w-9 object-contain"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap gap-1.5 text-[11px] text-indigo-100">
                        <span className="bg-white/15 px-2.5 py-1 rounded-lg">District Matrix</span>
                        <span className="bg-white/15 px-2.5 py-1 rounded-lg">Geo Heatmaps</span>
                        <span className="bg-white/15 px-2.5 py-1 rounded-lg">AI Clustering</span>
                      </div>
                      <a
                        href="https://flood-support-analytics.vercel.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-white text-indigo-700 hover:bg-indigo-50 px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-colors shrink-0"
                      >
                        <span>Open Analytics</span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                </section>

                {/* Sri Lanka Emergency Hotlines */}
                <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6" aria-label="Emergency Numbers">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Sri Lanka Emergency Hotlines</h3>
                      <p className="text-xs text-slate-500">Tap any number to call directly</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/citizen/emergency-contacts')}
                      className="text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      All District Contacts →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {emergencyHotlines.map((hotline) => (
                      <a
                        key={hotline.number}
                        href={`tel:${hotline.number}`}
                        className={`rounded-2xl p-4 border border-slate-200/80 bg-slate-50/60 hover:bg-white transition-all flex items-center gap-3 ${hotline.border} hover:shadow-sm`}
                      >
                        <div className={`p-2.5 rounded-xl ${hotline.bg} ${hotline.color} shrink-0`}>
                          <PhoneCall className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xl font-extrabold leading-none ${hotline.color}`}>
                            {hotline.number}
                          </p>
                          <p className="text-xs font-bold text-slate-800 mt-1 truncate">{hotline.label}</p>
                          <p className="text-[11px] text-slate-500 truncate">{hotline.sub}</p>
                        </div>
                      </a>
                    ))}
                  </div>
                </section>

                {/* My SOS Section - Only show if user is logged in */}
                {citizenAuthService.isAuthenticated() && (
                  <section className="pt-2">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-3">My SOS Signals</h2>
                    <CitizenSOSDashboard />
                  </section>
                )}
              </main>

      {/* Disaster Guide Modal */}
            {selectedGuide && (
              <div
                className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
                onClick={() => setSelectedGuide(null)}
              >
                <div
                  className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-slate-200 animate-slideUp"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-2xl bg-indigo-50">
                        <img
                          src={selectedGuide.icon}
                          alt={selectedGuide.title}
                          className="h-10 w-10 object-contain"
                        />
                      </div>
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {selectedGuide.title} Safety Guide
                        </h3>
                        <p className="text-xs text-slate-500">{selectedGuide.summary}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedGuide(null)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      aria-label="Close guide"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <ul className="space-y-2.5 mb-5">
                    {selectedGuide.tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-slate-700 bg-slate-50 rounded-xl p-3"
                      >
                        <span className="h-5 w-5 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGuide(null);
                        navigate('/citizen/chat');
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors"
                    >
                      Ask AI Assistant
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGuide(null);
                        navigate('/citizen/emergency-contacts');
                      }}
                      className="border border-slate-200 hover:bg-slate-50 text-slate-700 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors"
                    >
                      Emergency Numbers
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Accept-Cookies Style Portfolio Notice Toast */}
            {showPortfolioToast && (
              <div
                role="status"
                aria-live="polite"
                className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-slate-700/80 p-4 animate-slideUp"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300 shrink-0 mt-0.5">
                    <Archive className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                      This app was active during the <strong className="text-white">Sri Lanka floods</strong>.
                      With the disaster over and <strong className="text-white">WSO2 APIs</strong> not updating
                      in real time, it&apos;s showcased as a <strong className="text-indigo-300">portfolio piece</strong>.
                    </p>
                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPortfolioToast(false)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-colors"
                      >
                        Got it
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPortfolioToast(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                    aria-label="Dismiss notice"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <Footer />
          </div>
          );
};

          export default CitizenDashboard;
