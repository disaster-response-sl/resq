import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, MapPin, AlertCircle, ArrowLeft, CheckCircle, ChevronDown, ChevronUp, User, Users, Home } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { citizenAuthService } from '../services/citizenAuthService';
import CitizenNavbar from './CitizenNavbar';

interface Location {
  lat: number;
  lng: number;
}

const CitizenSOSPage: React.FC = () => {
  const navigate = useNavigate();
  const [location, setLocation] = useState<Location | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  // Contact Information (Optional)
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  
  // Location Details (Optional)
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [district, setDistrict] = useState('');
  
  // Emergency Details (Optional)
  const [emergencyType, setEmergencyType] = useState('');
  const [numberOfPeople, setNumberOfPeople] = useState('');
  const [hasChildren, setHasChildren] = useState(false);
  const [hasElderly, setHasElderly] = useState(false);
  const [hasDisabled, setHasDisabled] = useState(false);
  const [hasMedical, setHasMedical] = useState(false);
  
  // Current Situation (Optional)
  const [waterLevel, setWaterLevel] = useState('');
  const [safeDuration, setSafeDuration] = useState('');
  const [buildingType, setBuildingType] = useState('');
  const [floorLevel, setFloorLevel] = useState('');
  
  // Resources (Optional)
  const [hasFood, setHasFood] = useState(false);
  const [hasWater, setHasWater] = useState(false);
  const [hasPower, setHasPower] = useState(false);
  const [batteryPercent, setBatteryPercent] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const districts = [
    'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
    'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
    'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee',
    'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
    'Monaragala', 'Ratnapura', 'Kegalle'
  ];

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Location error:', error);
          // Default to Colombo
          setLocation({ lat: 6.9271, lng: 79.8612 });
          toast.error('Using default location. Please enable GPS for accurate location.');
        }
      );
    } else {
      setLocation({ lat: 6.9271, lng: 79.8612 });
      toast.error('Geolocation not supported. Using default location.');
    }
  };

  const handleSendSOS = async () => {
    if (!location) {
      toast.error('Unable to get your location. Please try again.');
      return;
    }

    if (!privacyConsent) {
      toast.error('Please accept the Privacy Policy. Your emergency signal will still be sent, but consent helps us serve you better.');
      // Allow submission anyway for emergency purposes
    }

    setSending(true);

    try {
      // Get token if user is logged in
      const token = citizenAuthService.getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      console.log('[CITIZEN SOS] Token:', token ? 'Present' : 'Not found');
      console.log('[CITIZEN SOS] Sending with headers:', headers);

      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/public/sos`,
        {
          location: {
            lat: location.lat,
            lng: location.lng,
          },
          message: message || 'Emergency SOS - Need immediate assistance',
          priority: 'high',
          // Optional contact details
          contact: fullName || phoneNumber || alternatePhone ? {
            fullName: fullName || undefined,
            phoneNumber: phoneNumber || undefined,
            alternatePhone: alternatePhone || undefined,
          } : undefined,
          // Optional location details
          locationDetails: address || landmark || district ? {
            address: address || undefined,
            landmark: landmark || undefined,
            district: district || undefined,
          } : undefined,
          // Optional emergency details
          emergencyDetails: emergencyType || numberOfPeople || hasChildren || hasElderly || hasDisabled || hasMedical ? {
            type: emergencyType || undefined,
            numberOfPeople: numberOfPeople ? parseInt(numberOfPeople) : undefined,
            hasChildren,
            hasElderly,
            hasDisabled,
            hasMedical,
          } : undefined,
          // Optional current situation
          currentSituation: waterLevel || safeDuration || buildingType || floorLevel ? {
            waterLevel: waterLevel || undefined,
            safeDuration: safeDuration || undefined,
            buildingType: buildingType || undefined,
            floorLevel: floorLevel || undefined,
          } : undefined,
          // Optional resources
          resources: {
            hasFood,
            hasWater,
            hasPower,
            batteryPercent: batteryPercent ? parseInt(batteryPercent) : undefined,
          },
        },
        { headers }
      );

      if (response.data.success) {
        setSent(true);
        toast.success('SOS sent successfully! Help is on the way.');
        
        // Reset after 5 seconds
        setTimeout(() => {
          setSent(false);
          setMessage('');
          setFullName('');
          setPhoneNumber('');
          setAlternatePhone('');
          setAddress('');
          setLandmark('');
          setDistrict('');
          setEmergencyType('');
          setNumberOfPeople('');
          setHasChildren(false);
          setHasElderly(false);
          setHasDisabled(false);
          setHasMedical(false);
          setWaterLevel('');
          setSafeDuration('');
          setBuildingType('');
          setFloorLevel('');
          setHasFood(false);
          setHasWater(false);
          setHasPower(false);
          setBatteryPercent('');
          setShowDetails(false);
        }, 5000);
      }
    } catch (error: any) {
      console.error('SOS send error:', error);
      toast.error(error.response?.data?.message || 'Failed to send SOS. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/80 pb-24 lg:pb-8">
      <CitizenNavbar />

      {/* Page Subheader */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/citizen')}
              className="p-2 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-2xl bg-red-50 shrink-0">
                <img src="/icons/sos.png" alt="SOS" className="h-8 w-8 object-contain" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Emergency SOS</h1>
                <p className="text-slate-500 text-xs sm:text-sm">Send distress signal with your location</p>
              </div>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            Priority Dispatch
          </span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Warning Banner */}
          <div className="bg-rose-50 border border-rose-200/90 p-4 rounded-2xl">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-red-800 text-sm mb-0.5">Emergency Use Only</h3>
                <p className="text-red-700 text-xs sm:text-sm leading-relaxed">
                  This SOS button is for life-threatening emergencies only. Misuse may result in penalties.
                  Your location will be shared with emergency responders.
                </p>
              </div>
            </div>
          </div>

          {/* Location Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
            <div className="flex items-center space-x-2 mb-3">
              <div className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600">
                <MapPin className="h-4 w-4" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Your Location</h3>
            </div>
            {location ? (
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4">
                <p className="text-xs font-medium text-indigo-800 mb-1.5">Location will be sent with SOS:</p>
                <div className="font-mono text-xs sm:text-sm text-slate-800 space-y-0.5">
                  <p>Latitude: {location.lat.toFixed(6)}</p>
                  <p>Longitude: {location.lng.toFixed(6)}</p>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 rounded-2xl p-4">
                <p className="text-sm text-slate-500">Getting your location...</p>
              </div>
            )}
          </div>

          {/* Quick Message Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3">Quick Message (Optional)</h3>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Briefly describe your emergency..."
              className="w-full px-4 py-3 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm"
              rows={3}
              maxLength={500}
              disabled={sending || sent}
            />
            <p className="text-xs text-slate-400 mt-2">{message.length}/500 characters</p>
          </div>

          {/* Expandable Detailed Form */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
              type="button"
              disabled={sending || sent}
            >
              <div className="flex items-center space-x-2.5">
                <AlertCircle className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Provide More Details (Optional)
                </h3>
              </div>
              {showDetails ? (
                <ChevronUp className="h-5 w-5 text-slate-500" />
              ) : (
                <ChevronDown className="h-5 w-5 text-slate-500" />
              )}
            </button>

            {showDetails && (
              <div className="px-6 pb-6 space-y-6">
                {/* Contact Information */}
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <User className="h-5 w-5 text-blue-600" />
                    <h4 className="font-semibold text-gray-800">Contact Information</h4>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Phone Number (e.g., 0771234567)"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                    <input
                      type="tel"
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      placeholder="Alternate Phone Number"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                  </div>
                </div>

                {/* Location Details */}
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    <h4 className="font-semibold text-gray-800">Location Details</h4>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Address / Area Name"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Nearby Landmark"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    >
                      <option value="">Select District</option>
                      {districts.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Emergency Details */}
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <h4 className="font-semibold text-gray-800">Emergency Details</h4>
                  </div>
                  <div className="space-y-3">
                    <select
                      value={emergencyType}
                      onChange={(e) => setEmergencyType(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    >
                      <option value="">Select Emergency Type</option>
                      <option value="flood">Trapped by Flood</option>
                      <option value="landslide">Landslide</option>
                      <option value="cyclone">Cyclone/Storm</option>
                      <option value="fire">Fire</option>
                      <option value="building_collapse">Building Collapse</option>
                      <option value="medical">Medical Emergency</option>
                      <option value="other">Other Emergency</option>
                    </select>
                    <input
                      type="number"
                      value={numberOfPeople}
                      onChange={(e) => setNumberOfPeople(e.target.value)}
                      placeholder="Number of People Affected"
                      min="1"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasChildren}
                          onChange={(e) => setHasChildren(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Children Present</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasElderly}
                          onChange={(e) => setHasElderly(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Elderly Present</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasDisabled}
                          onChange={(e) => setHasDisabled(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Disabled Person</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasMedical}
                          onChange={(e) => setHasMedical(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Medical Needs</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Current Situation */}
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <Home className="h-5 w-5 text-blue-600" />
                    <h4 className="font-semibold text-gray-800">Current Situation</h4>
                  </div>
                  <div className="space-y-3">
                    <select
                      value={waterLevel}
                      onChange={(e) => setWaterLevel(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    >
                      <option value="">Water Level (if flooded)</option>
                      <option value="ankle">Ankle Level</option>
                      <option value="knee">Knee Level</option>
                      <option value="waist">Waist Level</option>
                      <option value="chest">Chest Level</option>
                      <option value="neck">Neck Level / Rising Fast</option>
                    </select>
                    <input
                      type="text"
                      value={safeDuration}
                      onChange={(e) => setSafeDuration(e.target.value)}
                      placeholder="How long can you stay safe? (e.g., 2 hours)"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                    <select
                      value={buildingType}
                      onChange={(e) => setBuildingType(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    >
                      <option value="">Building Type</option>
                      <option value="concrete">Concrete Building</option>
                      <option value="brick">Brick Building</option>
                      <option value="wood">Wooden Structure</option>
                      <option value="tin">Tin/Temporary Shelter</option>
                    </select>
                    <input
                      type="text"
                      value={floorLevel}
                      onChange={(e) => setFloorLevel(e.target.value)}
                      placeholder="Floor Level (e.g., Ground Floor, 2nd Floor)"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                  </div>
                </div>

                {/* Available Resources */}
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <Users className="h-5 w-5 text-blue-600" />
                    <h4 className="font-semibold text-gray-800">Available Resources</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasFood}
                          onChange={(e) => setHasFood(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Food</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasWater}
                          onChange={(e) => setHasWater(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Water</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hasPower}
                          onChange={(e) => setHasPower(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          disabled={sending || sent}
                        />
                        <span className="text-sm text-gray-700">Power</span>
                      </label>
                    </div>
                    <input
                      type="number"
                      value={batteryPercent}
                      onChange={(e) => setBatteryPercent(e.target.value)}
                      placeholder="Phone Battery Percentage (%)"
                      min="0"
                      max="100"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={sending || sent}
                    />
                  </div>
                </div>

                <p className="text-sm text-gray-500 bg-blue-50 p-3 rounded-lg">
                  💡 All these fields are optional. Provide as much detail as possible to help responders assist you better, but you can submit with just your location if needed.
                </p>
              </div>
            )}
          </div>

          {/* Privacy Consent */}
          <div className="flex items-start space-x-3 p-4 bg-amber-50/80 rounded-2xl border border-amber-200/80">
            <input
              type="checkbox"
              id="privacy-consent"
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
              className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded"
            />
            <label htmlFor="privacy-consent" className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              I agree to the{' '}
              <a
                href="https://github.com/disaster-response-sl/resq/blob/main/docs/PRIVACY_AND_SECURITY.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-700 underline font-semibold"
              >
                Privacy Policy
              </a>
              {' '}and consent to sharing my location and emergency details for response purposes.
              <span className="block mt-1.5 text-xs text-amber-800 font-medium">
                Note: Your SOS signal will be sent regardless to ensure your safety, but providing consent helps us serve you better.
              </span>
            </label>
          </div>

          {/* SOS Button */}
          {!sent ? (
            <button
              onClick={handleSendSOS}
              disabled={sending || !location}
              className={`w-full py-5 sm:py-6 rounded-2xl shadow-lg text-white text-lg sm:text-xl font-extrabold transition-all transform ${
                sending
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-red-600 hover:bg-red-700 active:scale-[0.99]'
              } ${!location ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {sending ? (
                <div className="flex items-center justify-center space-x-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  <span>Sending SOS...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-3">
                  <Phone className="h-7 w-7" />
                  <span>SEND SOS EMERGENCY</span>
                </div>
              )}
            </button>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-7 text-center">
              <CheckCircle className="h-14 w-14 text-emerald-600 mx-auto mb-3" />
              <h3 className="text-xl font-extrabold text-emerald-900 mb-1.5">SOS Sent Successfully!</h3>
              <p className="text-sm text-emerald-700">
                Emergency responders have been notified of your location. Help is on the way.
              </p>
            </div>
          )}

          {/* Emergency Contacts */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3">Alternative Emergency Contacts</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href="tel:119"
                className="flex items-center justify-between bg-slate-50 hover:bg-red-50/60 border border-slate-200/80 hover:border-red-200 rounded-2xl p-4 transition-all"
              >
                <div>
                  <p className="font-bold text-slate-900 text-sm">Police / Emergency</p>
                  <p className="text-xs text-slate-500">All emergencies</p>
                </div>
                <span className="text-xl font-extrabold text-red-600">119</span>
              </a>
              <a
                href="tel:1990"
                className="flex items-center justify-between bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/80 hover:border-emerald-200 rounded-2xl p-4 transition-all"
              >
                <div>
                  <p className="font-bold text-slate-900 text-sm">Suwa Seriya</p>
                  <p className="text-xs text-slate-500">Ambulance</p>
                </div>
                <span className="text-xl font-extrabold text-emerald-600">1990</span>
              </a>
              <a
                href="tel:110"
                className="flex items-center justify-between bg-slate-50 hover:bg-orange-50/60 border border-slate-200/80 hover:border-orange-200 rounded-2xl p-4 transition-all"
              >
                <div>
                  <p className="font-bold text-slate-900 text-sm">Fire &amp; Rescue</p>
                  <p className="text-xs text-slate-500">Fire brigade</p>
                </div>
                <span className="text-xl font-extrabold text-orange-600">110</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitizenSOSPage;
