import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import axios from 'axios';
import toast from 'react-hot-toast';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { sriLankaFloodDataService, type WaterLevelReading } from '../services/sriLankaFloodDataService';
import { EnhancedMapCard } from './EnhancedMapCard';
import CitizenNavbar from './CitizenNavbar';

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Location {
  lat: number;
  lng: number;
}

interface Disaster {
  _id: string;
  name: string;
  type: string;
  severity: string;
  location: {
    lat: number;
    lng: number;
  };
  affected_radius: number;
  status: string;
}

interface FloodData {
  id: string;
  location: string;
  severity: string;
  water_level: number;
  lat: number;
  lng: number;
  timestamp: string;
  alert_status?: string;
  rising_or_falling?: string;
  remarks?: string;
}

interface ReliefCamp {
  id: string;
  full_name: string;
  address: string;
  latitude: number;
  longitude: number;
  establishment_type: string;
  num_men?: number;
  num_women?: number;
  num_children?: number;
  urgency: string;
  status: string;
  assistance_types: string[];
  distance_km?: number;
}

interface SOSSignal {
  _id: string;
  location: {
    lat: number;
    lng: number;
  };
  message: string;
  priority: string;
  status: string;
  timestamp: string;
}

interface UserReport {
  _id: string;
  location: {
    lat: number;
    lng: number;
  };
  type: string;
  description: string;
  status: string;
  timestamp: string;
}

// Component to update map view
const ChangeView: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  map.setView(center, zoom);
  return null;
};

const CitizenMapPage: React.FC = () => {
  const navigate = useNavigate();
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [disasters, setDisasters] = useState<Disaster[]>([]);
  const [floodData, setFloodData] = useState<FloodData[]>([]);
  const [reliefCamps, setReliefCamps] = useState<ReliefCamp[]>([]);
  const [sosSignals, setSOSSignals] = useState<SOSSignal[]>([]);
  const [externalSOSSignals, setExternalSOSSignals] = useState<any[]>([]);
  const [userReports, setUserReports] = useState<UserReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFloods, setShowFloods] = useState(true);
  const [showDisasters, setShowDisasters] = useState(true);
  const [showReliefCamps, setShowReliefCamps] = useState(true);
  const [showSOSSignals, setShowSOSSignals] = useState(true);
  const [showExternalSOS, setShowExternalSOS] = useState(true);
  const [showUserReports, setShowUserReports] = useState(true);

  useEffect(() => {
    getCurrentLocation();
    fetchDisasters();
    fetchFloodData();
    fetchReliefCamps();
    fetchSOSSignals();
    fetchExternalSOSSignals();
    fetchUserReports();
  }, []);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Location error:', error);
          setUserLocation({ lat: 6.9271, lng: 79.8612 }); // Default to Colombo
        }
      );
    } else {
      setUserLocation({ lat: 6.9271, lng: 79.8612 });
    }
  };

  const fetchDisasters = async () => {
    try {
      // HYBRID DATA MODEL: Fetch from MongoDB disasters
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/public/disasters`
      );

      if (response.data.success) {
        const mongoDisasters = response.data.data.filter((d: Disaster) => d.status === 'active');
        setDisasters(mongoDisasters);
        console.log(`✅ Loaded ${mongoDisasters.length} disasters from MongoDB`);
      }
    } catch (error) {
      console.error('Disasters fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFloodData = async () => {
    try {
      // Use the official Sri Lanka Flood Data API (lk-flood-api.vercel.app)
      const activeAlerts = await sriLankaFloodDataService.getActiveAlerts();
      const stations = await sriLankaFloodDataService.getStations();
      
      // Combine alerts with station location data
      const floods = activeAlerts.map((alert: WaterLevelReading) => {
        const station = stations.find(s => s.name === alert.station_name);
        return {
          id: alert.station_name,
          location: `${alert.station_name} - ${alert.river_name}`,
          severity: alert.alert_status.toLowerCase(),
          water_level: alert.water_level,
          lat: station?.lat_lng[0] || 0,
          lng: station?.lat_lng[1] || 0,
          timestamp: alert.timestamp,
          alert_status: alert.alert_status,
          rising_or_falling: alert.rising_or_falling,
          remarks: alert.remarks,
          rainfall_mm: alert.rainfall_mm,
          flood_score: alert.flood_score
        };
      }).filter(f => f.lat !== 0 && f.lng !== 0); // Filter out stations without location data

      setFloodData(floods);
      console.log(`Loaded ${floods.length} real-time flood alerts from DMC (Sri Lanka Flood API)`);
    } catch (error) {
      console.error('Flood data fetch error:', error);
      // Fallback to local backend if API fails
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/public/flood-alerts`
        );
        if (response.data.success && response.data.data) {
          setFloodData(response.data.data);
          console.log(`Loaded ${response.data.data.length} flood alerts from local backend`);
        }
      } catch (backendError) {
        console.error('Backend flood data also failed:', backendError);
      }
    }
  };

  // DEBUG: Expose function to check what backend returns
  (window as any).debugSOSSignals = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
      const response = await axios.get(`${API_BASE}/api/public/sos-signals-debug`);
      console.log('🔍 DEBUG SOS SIGNALS:', response.data);
      console.table(response.data.analysis);
      return response.data;
    } catch (err) {
      console.error('Debug endpoint failed:', err);
    }
  };

  const fetchSOSSignals = async () => {
    try {
      // HYBRID DATA MODEL: Fetch ALL MongoDB SOS signals for emergency response
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/public/sos-signals?limit=100`
      );
      if (response.data.success) {
        const validSignals = response.data.data.filter((sos: SOSSignal) => {
          const hasValidLocation = sos.location && 
                                  typeof sos.location.lat === 'number' && 
                                  typeof sos.location.lng === 'number' &&
                                  !isNaN(sos.location.lat) &&
                                  !isNaN(sos.location.lng);
          
          if (!hasValidLocation) {
            console.warn('⚠️ Invalid SOS signal location:', sos);
          }
          return hasValidLocation;
        });

        setSOSSignals(validSignals);
        console.log(`✅ Loaded ${validSignals.length} valid SOS signals from MongoDB (${response.data.data.length} total)`);
      }
    } catch (error) {
      console.error('SOS signals fetch error:', error);
    }
  };

  const fetchExternalSOSSignals = async () => {
    try {
      // HYBRID DATA MODEL: Fetch external SOS Emergency API data
      const { externalDataService } = await import('../services/externalDataService');
      const response = await externalDataService.getPublicSOSEmergencyRequests({
        limit: 100,
      });
      
      if (response.success && response.data && response.data.length > 0) {
        setExternalSOSSignals(response.data);
        console.log(`✅ Loaded ${response.data.length} SOS emergency requests from External API`);
      } else {
        console.log('⚠️ External SOS API returned no data or failed authentication (401)');
        setExternalSOSSignals([]);
      }
    } catch (error: any) {
      // Silently fail - external API may not be available
      console.log('⚠️ External SOS API not available:', error.message || error);
      setExternalSOSSignals([]);
    }
  };

  const fetchUserReports = async () => {
    try {
      // HYBRID DATA MODEL: Fetch MongoDB user incident reports
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/public/user-reports?limit=100`
      );
      if (response.data.success) {
        setUserReports(response.data.data);
        console.log(`✅ Loaded ${response.data.data.length} user reports from MongoDB`);
      }
    } catch (error) {
      console.error('User reports fetch error:', error);
    }
  };

  const fetchReliefCamps = async () => {
    try {
      // HYBRID DATA MODEL: Fetch FloodSupport API (requests + contributions) AND MongoDB help requests
      const baseParams = new URLSearchParams();
      baseParams.append('limit', '500');
      
      if (userLocation) {
        baseParams.append('lat', userLocation.lat.toString());
        baseParams.append('lng', userLocation.lng.toString());
        baseParams.append('radius_km', '100'); // 100km radius
        baseParams.append('sort', 'distance');
      }

      const apiUrl = import.meta.env.VITE_PUBLIC_DATA_API_URL || 'https://api.floodsupport.org/default/sri-lanka-flood-relief-jm/v1.0';

      // Import tokenManager dynamically
      const { default: tokenManager } = await import('../utils/tokenManager');

      // Fetch REQUESTS from FloodSupport Public Data API
      const requestParams = new URLSearchParams(baseParams);
      requestParams.append('type', 'requests');
      const requestsResponse = await tokenManager.makeAuthenticatedRequest(
        `${apiUrl}/public-data-api?${requestParams.toString()}`
      ).catch((error) => {
        if (error.response?.status === 401) {
          console.log('⚠️ FloodSupport relief requests API: 401 Authentication required');
        } else {
          console.log('⚠️ FloodSupport relief requests API error:', error.message);
        }
        return { data: { requests: [] } };
      });

      // Fetch CONTRIBUTIONS from FloodSupport Public Data API
      const contributionParams = new URLSearchParams(baseParams);
      contributionParams.append('type', 'contributions');
      const contributionsResponse = await tokenManager.makeAuthenticatedRequest(
        `${apiUrl}/public-data-api?${contributionParams.toString()}`
      ).catch((error) => {
        if (error.response?.status === 401) {
          console.log('⚠️ FloodSupport contributions API: 401 Authentication required');
        } else {
          console.log('⚠️ FloodSupport contributions API error:', error.message);
        }
        return { data: { contributions: [] } };
      });

      // Fetch MongoDB help requests (user incident reports)
      const mongoResponse = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/public/user-reports?status=pending&limit=100`
      ).catch(() => ({ data: { success: false, data: [] } }));

      // FloodSupport API response: { requests: [...], contributions: [...], meta: {...} }
      const floodSupportRequests = requestsResponse.data.requests || [];
      const floodSupportContributions = contributionsResponse.data.contributions || [];
      const mongoHelp = mongoResponse.data.success ? mongoResponse.data.data : [];

      // Map FloodSupport help requests (relief camps)
      const requestCamps = floodSupportRequests.map((item: any) => ({
        id: item.id,
        full_name: item.full_name,
        address: item.address,
        latitude: item.latitude,
        longitude: item.longitude,
        establishment_type: item.establishment_type,
        num_men: item.num_men,
        num_women: item.num_women,
        num_children: item.num_children,
        urgency: item.urgency,
        status: item.status,
        assistance_types: item.assistance_types || [],
        distance_km: item.distance_km,
        source: 'floodsupport_request'
      }));

      // Map FloodSupport contributions (volunteers offering help)
      const contributionCamps = floodSupportContributions.map((contrib: any) => ({
        id: contrib.id,
        full_name: `💚 ${contrib.full_name} (Volunteer)`,
        address: contrib.address,
        latitude: contrib.latitude,
        longitude: contrib.longitude,
        establishment_type: 'Volunteer Contribution',
        urgency: 'low',
        status: contrib.status || 'available',
        assistance_types: [...(contrib.goods_types || []), ...(contrib.services_types || []), ...(contrib.labor_types || [])],
        distance_km: contrib.distance_km,
        source: 'floodsupport_contribution'
      }));

      // Map MongoDB help requests to relief camp format
      const mongoHelpAsCamps = mongoHelp.map((help: any) => {
        const typeLabels: any = {
          food: 'Food Shortage',
          shelter: 'Shelter Needed',
          medical: 'Medical Emergency',
          danger: 'Danger Alert'
        };
        
        return {
          id: help._id,
          full_name: typeLabels[help.type] || 'Help Request',
          address: help.description || 'No description',
          latitude: help.location.lat,
          longitude: help.location.lng,
          establishment_type: typeLabels[help.type] || 'Help Needed',
          urgency: help.type === 'medical' ? 'emergency' : 'high',
          status: help.status,
          assistance_types: [help.type],
          source: 'mongodb'
        };
      });

      // Merge ALL sources
      const allCamps = [...requestCamps, ...contributionCamps, ...mongoHelpAsCamps];
      setReliefCamps(allCamps);
      
      // Detailed logging
      if (allCamps.length === 0) {
        console.log('⚠️ No relief data loaded from any source. External APIs may require authentication.');
      } else {
        console.log(`✅ HYBRID Relief Map: ${requestCamps.length} FloodSupport requests + ${contributionCamps.length} contributions + ${mongoHelpAsCamps.length} MongoDB help = ${allCamps.length} total`);
      }
    } catch (error: any) {
      console.error('Relief camps fetch error:', error.message || error);
      // Don't show error toast - relief camps are optional
      setReliefCamps([]);
    }
  };

  const getSeverityColor = (severity: string): string => {
    switch (severity.toLowerCase()) {
      case 'critical':
      case 'high':
        return '#dc2626'; // red-600
      case 'medium':
        return '#f59e0b'; // amber-500
      case 'low':
        return '#3b82f6'; // blue-600
      default:
        return '#6b7280'; // gray-500
    }
  };

  const getRadiusMultiplier = (severity: string): number => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return 3000;
      case 'high':
        return 2000;
      case 'medium':
        return 1000;
      default:
        return 500;
    }
  };

  // Custom icons
  const createCustomIcon = (color: string, icon: string) => {
    return L.divIcon({
      html: `<div style="background-color: ${color}; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3); font-size: 18px;">${icon}</div>`,
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });
  };

  const userIcon = createCustomIcon('#3b82f6', '📍');
  const floodIcon = (severity: string) => createCustomIcon(getSeverityColor(severity), '🌊');
  const reliefIcon = (urgency: string) => {
    const color = urgency === 'emergency' ? '#dc2626' : 
                  urgency === 'high' ? '#f59e0b' : 
                  urgency === 'medium' ? '#3b82f6' : '#10b981';
    return createCustomIcon(color, '⛺');
  };
  const disasterIcon = (type: string) => {
    const icons: { [key: string]: string } = {
      flood: '🌊',
      earthquake: '🌍',
      cyclone: '🌪️',
      landslide: '⛰️',
      fire: '🔥',
    };
    return createCustomIcon('#dc2626', icons[type.toLowerCase()] || '⚠️');
  };

  const defaultCenter: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [6.9271, 79.8612];

  return (
    <div className="min-h-screen bg-slate-50/80 flex flex-col pb-24 lg:pb-0">
      <CitizenNavbar />

      {/* Page Subheader */}
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/citizen')}
              className="p-2 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="p-2 rounded-2xl bg-sky-50 shrink-0">
              <img src="/icons/flood.png" alt="Risk Map" className="h-7 w-7 object-contain" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">Risk Map</h1>
              <p className="text-slate-500 text-xs">Real-time disaster zones, flood alerts &amp; relief camps</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              fetchDisasters();
              fetchFloodData();
              fetchReliefCamps();
              fetchSOSSignals();
              fetchExternalSOSSignals();
              fetchUserReports();
              toast.success('Map data refreshed');
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors shadow-sm shrink-0"
          >
            Refresh Data
          </button>
        </div>
      </header>

      {/* Layer Controls */}
      <div className="bg-white/90 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <label className="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showDisasters}
                onChange={(e) => setShowDisasters(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded"
              />
              <span>Disasters</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showFloods}
                onChange={(e) => setShowFloods(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded"
              />
              <span>Floods (DMC)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showSOSSignals}
                onChange={(e) => setShowSOSSignals(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded"
              />
              <span>SOS Signals (Local)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showExternalSOS}
                onChange={(e) => setShowExternalSOS(e.target.checked)}
                className="w-3.5 h-3.5 text-red-600 rounded"
              />
              <span>SOS Emergency (External)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showUserReports}
                onChange={(e) => setShowUserReports(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded"
              />
              <span>User Reports</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showReliefCamps}
                onChange={(e) => setShowReliefCamps(e.target.checked)}
                className="w-3.5 h-3.5 text-indigo-600 rounded"
              />
              <span>Relief Camps</span>
            </label>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative" style={{ minHeight: '600px' }}>
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading map data...</p>
            </div>
          </div>
        ) : (
          <MapContainer
            center={defaultCenter}
            zoom={10}
            style={{ height: '100%', width: '100%', minHeight: '600px' }}
          >
            <ChangeView center={defaultCenter} zoom={10} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* User Location */}
            {userLocation && (
              <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                <Popup>
                  <div className="text-center">
                    <p className="font-bold text-blue-600">Your Location</p>
                    <p className="text-xs text-gray-600">
                      {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Disasters */}
            {showDisasters &&
              disasters.map((disaster) => (
                <React.Fragment key={disaster._id}>
                  <Circle
                    center={[disaster.location.lat, disaster.location.lng]}
                    radius={disaster.affected_radius || getRadiusMultiplier(disaster.severity)}
                    pathOptions={{
                      color: getSeverityColor(disaster.severity),
                      fillColor: getSeverityColor(disaster.severity),
                      fillOpacity: 0.2,
                    }}
                  />
                  <Marker
                    position={[disaster.location.lat, disaster.location.lng]}
                    icon={disasterIcon(disaster.type)}
                  >
                    <Popup maxWidth={400} minWidth={280} closeButton={false}>
                      <EnhancedMapCard
                        type="disaster"
                        priority={disaster.severity?.toUpperCase() as any}
                        title={disaster.name}
                        reference={disaster._id}
                        location={{
                          lat: disaster.location.lat,
                          lng: disaster.location.lng,
                          address: `Affected radius: ${((disaster.affected_radius || 1000) / 1000).toFixed(1)} km`,
                        }}
                        data={{
                          type: disaster.type,
                          severity: disaster.severity,
                          status: disaster.status,
                          affected_radius: disaster.affected_radius,
                        }}
                      />
                    </Popup>
                  </Marker>
                </React.Fragment>
              ))}

            {/* Flood Data */}
            {showFloods &&
              floodData.map((flood) => (
                <Marker
                  key={flood.id}
                  position={[flood.lat, flood.lng]}
                  icon={floodIcon(flood.severity)}
                >
                  <Popup maxWidth={400} minWidth={280} closeButton={false}>
                    <EnhancedMapCard
                      type="flood"
                      priority={flood.severity?.toUpperCase() as any}
                      title={flood.location || 'Flood Alert'}
                      reference={flood.id}
                      location={{
                        lat: flood.lat,
                        lng: flood.lng,
                        address: flood.location,
                      }}
                      data={{
                        waterLevel: `${flood.water_level}m ${flood.rising_or_falling ? `(${flood.rising_or_falling})` : ''}`,
                        alert_status: flood.alert_status || flood.severity,
                        severity: flood.severity,
                        remarks: flood.remarks,
                        timestamp: flood.timestamp,
                      }}
                    />
                  </Popup>
                </Marker>
              ))}

            {/* SOS Signals - HYBRID DATA MODEL: MongoDB user submissions - CLUSTERED for overlapping markers */}
            {showSOSSignals && (
              <MarkerClusterGroup
                chunkedLoading
                maxClusterRadius={70}
                spiderfyOnMaxZoom={true}
                showCoverageOnHover={true}
                zoomToBoundsOnClick={true}
              >
                {sosSignals
                  .filter(sos => 
                    sos.location && 
                    typeof sos.location.lat === 'number' && 
                    typeof sos.location.lng === 'number' &&
                    !isNaN(sos.location.lat) && 
                    !isNaN(sos.location.lng) &&
                    Math.abs(sos.location.lat) <= 90 && 
                    Math.abs(sos.location.lng) <= 180
                  )
                  .map((sos) => (
                  <Marker
                    key={sos._id}
                    position={[sos.location.lat, sos.location.lng]}
                    icon={createCustomIcon('#ef4444', '🚨')}
                  >
                  <Popup maxWidth={400} minWidth={280} closeButton={false}>
                    <EnhancedMapCard
                      type="sos"
                      priority={(sos.priority?.toUpperCase() as any) || 'HIGH'}
                      title="SOS Signal"
                      reference={sos._id}
                      location={{
                        lat: sos.location.lat,
                        lng: sos.location.lng,
                        address: 'User location',
                      }}
                      data={{
                        ...sos,
                        description: sos.message,
                        status: sos.status,
                        timestamp: sos.timestamp,
                      }}
                    />
                  </Popup>
                </Marker>
                  ))}
              </MarkerClusterGroup>
            )}

            {/* External SOS Emergency - HYBRID DATA MODEL: FloodSupport.org API */}
            {showExternalSOS &&
              externalSOSSignals
                .filter((req) => req.latitude && req.longitude)
                .map((req, index) => (
                  <Marker
                    key={`external-sos-${req.id || req.referenceNumber}-${index}`}
                    position={[req.latitude, req.longitude]}
                    icon={createCustomIcon('#dc2626', '⚠️')}
                  >
                    <Popup maxWidth={400} minWidth={280} closeButton={false}>
                      <EnhancedMapCard
                        type="sos"
                        priority={req.priority as any}
                        title={req.fullName || 'Emergency'}
                        reference={req.referenceNumber}
                        location={{
                          lat: req.latitude,
                          lng: req.longitude,
                          address: req.address || req.district || 'Location unavailable',
                        }}
                        data={req}
                      />
                    </Popup>
                  </Marker>
                ))}

            {/* User Reports - HYBRID DATA MODEL: MongoDB incident reports */}
            {showUserReports &&
              userReports.map((report) => (
                <Marker
                  key={report._id}
                  position={[report.location.lat, report.location.lng]}
                  icon={createCustomIcon('#f59e0b', '📝')}
                >
                  <Popup>
                    <div className="min-w-[200px]">
                      <h3 className="font-bold text-amber-600 mb-2 flex items-center">
                        📝 User Report
                      </h3>
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="font-semibold">Type:</span>{' '}
                          <span className="px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800">
                            {report.type}
                          </span>
                        </p>
                        <p>
                          <span className="font-semibold">Status:</span>{' '}
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-bold ${
                              report.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : report.status === 'investigating'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {report.status}
                          </span>
                        </p>
                        <p>
                          <span className="font-semibold">Description:</span> {report.description}
                        </p>
                        {report.timestamp && (
                          <p className="text-xs text-gray-500 mt-2">
                            {new Date(report.timestamp).toLocaleString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        )}
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <span className="text-xs text-blue-600 font-medium">📡 User Submitted</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}

            {/* Relief Camps */}
            {showReliefCamps &&
              reliefCamps.map((camp) => (
                <Marker
                  key={camp.id}
                  position={[camp.latitude, camp.longitude]}
                  icon={reliefIcon(camp.urgency)}
                >
                  <Popup maxWidth={400} minWidth={280} closeButton={false}>
                    <EnhancedMapCard
                      type="relief"
                      priority={camp.urgency?.toUpperCase() as any}
                      title={camp.full_name || 'Relief Camp'}
                      reference={camp.id}
                      location={{
                        lat: camp.latitude,
                        lng: camp.longitude,
                        address: camp.address,
                      }}
                      data={{
                        establishment_type: camp.establishment_type,
                        urgency: camp.urgency,
                        numberOfPeople: (camp.num_men || 0) + (camp.num_women || 0) + (camp.num_children || 0),
                        num_men: camp.num_men,
                        num_women: camp.num_women,
                        num_children: camp.num_children,
                        assistance_types: camp.assistance_types?.join(', '),
                        distance_km: camp.distance_km,
                        status: camp.status,
                      }}
                    />
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        )}
      </div>

      {/* Legend */}
      <div className="bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900">Map Legend</h3>
            <div className="text-xs text-slate-500">
              <span className="font-semibold text-slate-700">Data Sources:</span> DMC Flood API • Supabase Relief Data
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center space-x-2">
              <div className="w-3.5 h-3.5 rounded-full bg-blue-600 shrink-0"></div>
              <span>Your Location</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3.5 h-3.5 rounded-full bg-red-600 shrink-0"></div>
              <span>Critical Flood</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3.5 h-3.5 rounded-full bg-amber-500 shrink-0"></div>
              <span>Medium Risk</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3.5 h-3.5 rounded-full bg-emerald-600 shrink-0"></div>
              <span>Relief Camp</span>
            </div>
            <div className="flex items-center">
              <span className="text-xs bg-slate-100 text-slate-600 font-medium px-2.5 py-1 rounded-full">
                Live Layer Controls
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitizenMapPage;
