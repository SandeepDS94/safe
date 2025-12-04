import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { OPENROUTESERVICE_API_KEY } from '../config';
import { supabase } from '../supabaseClient';
import { Search, Navigation } from 'lucide-react';

// Fix for default marker icon in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const greenIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const orangeIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const redIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const defaultCenter = [40.7128, -74.0060];

// Mock Disaster Zones
const disasterZones = [
    { lat: 40.715, lng: -74.000, radius: 500, color: '#FF0000' }, // Fire
    { lat: 40.725, lng: -74.010, radius: 800, color: '#0000FF' }  // Flood
];

// Component to handle map centering
function RecenterMap({ center }) {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, 15);
        }
    }, [center, map]);
    return null;
}

export default function MapView() {
    const [userLocation, setUserLocation] = useState(null);
    const [shelters, setShelters] = useState([]);
    const [routePositions, setRoutePositions] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [nearestShelter, setNearestShelter] = useState(null);

    useEffect(() => {
        // Get User Location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const pos = [position.coords.latitude, position.coords.longitude];
                    setUserLocation(pos);
                },
                (error) => {
                    console.error("Error getting location", error);
                    // Fallback to default if location fails
                    fetchShelters(defaultCenter[0], defaultCenter[1]);
                }
            );
        } else {
            fetchShelters(defaultCenter[0], defaultCenter[1]);
        }
    }, []);

    // Fetch Shelters when User Location Changes and Poll for Updates
    useEffect(() => {
        let intervalId;

        const loadShelters = () => {
            if (userLocation) {
                fetchShelters(userLocation[0], userLocation[1]);
            }
        };

        // Initial load
        loadShelters();

        // Poll every 10 seconds
        intervalId = setInterval(loadShelters, 10000);

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [userLocation]);

    const getShelterIcon = (shelter) => {
        const occupancyRate = shelter.occupancy / shelter.capacity;
        if (occupancyRate >= 0.9) return redIcon; // Full or nearly full
        if (occupancyRate >= 0.5) return orangeIcon; // Moderately busy
        return greenIcon; // Plenty of space
    };

    const fetchShelters = async (lat, lng) => {
        try {
            const response = await fetch(`http://localhost:8000/api/shelters?lat=${lat}&lng=${lng}`);
            const data = await response.json();
            setShelters(data || []);
        } catch (error) {
            console.error("Error fetching shelters:", error);
        }
    };

    // Calculate Nearest Shelter
    useEffect(() => {
        if (userLocation && shelters.length > 0) {
            let minDistance = Infinity;
            let nearest = null;

            shelters.forEach(shelter => {
                const distance = Math.sqrt(
                    Math.pow(shelter.lat - userLocation[0], 2) +
                    Math.pow(shelter.lng - userLocation[1], 2)
                );
                if (distance < minDistance) {
                    minDistance = distance;
                    nearest = shelter;
                }
            });

            setNearestShelter(nearest);
        }
    }, [userLocation, shelters]);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery) return;

        setIsSearching(true);
        try {
            // Using Nominatim for search as ORS key seems to have access issues
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
            const data = await response.json();

            if (data && data.length > 0) {
                // Transform Nominatim result to match our expected structure or just use it directly
                // Nominatim returns: [{ lat, lon, display_name, ... }]
                const formattedResults = data.map(item => ({
                    properties: { label: item.display_name },
                    geometry: { coordinates: [parseFloat(item.lon), parseFloat(item.lat)] }
                }));
                setSearchResults(formattedResults);
            } else {
                setSearchResults([]);
            }
        } catch (error) {
            console.error("Error searching location:", error);
        } finally {
            setIsSearching(false);
        }
    };

    const selectLocation = (feature) => {
        const [lng, lat] = feature.geometry.coordinates;
        setUserLocation([lat, lng]);
        setSearchResults([]);
        setSearchQuery(feature.properties.label);
    };

    const calculateRoute = async (destination) => {
        if (!userLocation) return;

        try {
            // ORS expects [lng, lat]
            const start = [userLocation[1], userLocation[0]];
            const end = [destination.lng, destination.lat];

            const response = await fetch(`https://api.openrouteservice.org/v2/directions/driving-car?api_key=${OPENROUTESERVICE_API_KEY}&start=${start.join(',')}&end=${end.join(',')}`);
            const data = await response.json();

            if (data.features && data.features.length > 0) {
                // Decode polyline or use coordinates directly if GeoJSON
                const coordinates = data.features[0].geometry.coordinates;
                // Leaflet expects [lat, lng], ORS returns [lng, lat]
                const latLngs = coordinates.map(coord => [coord[1], coord[0]]);
                setRoutePositions(latLngs);
            }
        } catch (error) {
            console.error("Error calculating route:", error);
        }
    };

    return (
        <div className="h-full w-full relative">
            <MapContainer
                center={defaultCenter}
                zoom={13}
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {userLocation && <RecenterMap center={userLocation} />}

                {/* User Location Marker */}
                {userLocation && (
                    <Marker position={userLocation}>
                        <Popup>Your Location</Popup>
                    </Marker>
                )}

                {/* Disaster Zones */}
                {disasterZones.map((zone, idx) => (
                    <Circle
                        key={idx}
                        center={[zone.lat, zone.lng]}
                        radius={zone.radius}
                        pathOptions={{
                            fillColor: zone.color,
                            fillOpacity: 0.3,
                            color: zone.color,
                            opacity: 0.8,
                            weight: 2,
                        }}
                    />
                ))}

                {/* Shelter Markers */}
                {shelters.map(shelter => (
                    <Marker
                        key={shelter.id}
                        position={[shelter.lat, shelter.lng]}
                        icon={getShelterIcon(shelter)}
                        eventHandlers={{
                            click: () => calculateRoute(shelter),
                        }}
                        opacity={nearestShelter && nearestShelter.id === shelter.id ? 1 : 0.7}
                    >
                        <Popup>
                            <div className="p-2">
                                <h3 className="font-bold">{shelter.name}</h3>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${shelter.status === 'Open' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                        {shelter.status}
                                    </span>
                                    <span className="text-xs text-gray-600">
                                        {shelter.vacancy} spots left
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mb-2">
                                    Capacity: {shelter.occupancy} / {shelter.capacity}
                                </p>
                                {nearestShelter && nearestShelter.id === shelter.id && (
                                    <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full mb-2 inline-block">Nearest Shelter</span>
                                )}
                                <div className="flex flex-col gap-2 mt-2">
                                    <button
                                        onClick={() => calculateRoute(shelter)}
                                        className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-3 py-1.5 rounded text-sm flex items-center justify-center gap-1 w-full transition-colors"
                                    >
                                        <Navigation size={14} /> Show Route
                                    </button>
                                    <a
                                        href={`https://www.google.com/maps/dir/?api=1&origin=${userLocation ? `${userLocation[0]},${userLocation[1]}` : ''}&destination=${shelter.lat},${shelter.lng}&travelmode=driving`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm flex items-center justify-center gap-1 w-full transition-colors"
                                    >
                                        <Navigation size={14} /> Start Navigation
                                    </a>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                ))}

                {/* Route */}
                {routePositions.length > 0 && (
                    <Polyline positions={routePositions} color="blue" weight={5} opacity={0.7} />
                )}
            </MapContainer>

            {/* Search Box */}
            <div className="absolute top-4 left-4 right-4 z-[1000] max-w-md mx-auto">
                <form onSubmit={handleSearch} className="relative">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search location..."
                        className="w-full p-3 pl-10 rounded-lg shadow-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                    <Search className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    {isSearching && (
                        <div className="absolute right-3 top-3.5">
                            <div className="animate-spin h-5 w-5 border-2 border-blue-500 rounded-full border-t-transparent"></div>
                        </div>
                    )}
                </form>

                {/* Search Results Dropdown */}
                {searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                        {searchResults.map((result, idx) => (
                            <button
                                key={idx}
                                onClick={() => selectLocation(result)}
                                className="w-full text-left p-3 hover:bg-gray-50 border-b last:border-b-0 text-sm"
                            >
                                {result.properties.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="absolute bottom-4 left-4 right-4 bg-white p-3 rounded-lg shadow-lg z-[1000] opacity-90 max-w-sm">
                <h3 className="font-bold text-sm">Live Map</h3>
                <p className="text-xs text-gray-600">
                    {userLocation ? "Tracking your location." : "Locating you..."} Tap a shelter for route.
                </p>
            </div>
        </div >
    );
}
