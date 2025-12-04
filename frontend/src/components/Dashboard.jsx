import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { requestForToken, onMessageListener } from '../firebase';

export default function Dashboard() {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [weather, setWeather] = useState(null);
    const [notification, setNotification] = useState({ title: '', body: '' });

    useEffect(() => {
        // Get Location first
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                const { latitude, longitude } = position.coords;
                fetchAlerts(latitude, longitude);
                fetchWeather(latitude, longitude);
            }, () => {
                console.log("Location access denied. Using default.");
                fetchAlerts(40.7128, -74.0060);
                fetchWeather(40.7128, -74.0060);
            });
        } else {
            fetchAlerts(40.7128, -74.0060);
            fetchWeather(40.7128, -74.0060);
        }

        // Request FCM Token
        requestForToken();

        // Listen for foreground messages
        onMessageListener().then(payload => {
            setNotification({ title: payload.notification.title, body: payload.notification.body });
            console.log(payload);
        }).catch(err => console.log('failed: ', err));

        // Real-time subscription
        const subscription = supabase
            .channel('public:alerts')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, (payload) => {
                console.log('Real-time alert update:', payload);
                // Note: Real-time updates might need location context in a real app
                // For now, we just re-fetch with default or cached location if we stored it
                // Simpler to just let the user refresh or handle state better
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, []);

    const fetchAlerts = async (lat, lng) => {
        // Fetch local alerts from backend (which merges Supabase + Weather)
        try {
            const res = await fetch(`http://localhost:8000/api/alerts?lat=${lat}&lng=${lng}`);
            const data = await res.json();
            setAlerts(data);
        } catch (error) {
            console.error('Error fetching alerts:', error);
        }
        setLoading(false);
    };

    const fetchWeather = async (lat, lng) => {
        try {
            const res = await fetch(`http://localhost:8000/api/weather?lat=${lat}&lng=${lng}`);
            const data = await res.json();
            if (!data.error) {
                setWeather(data);
            }
        } catch (err) {
            console.error("Failed to fetch weather", err);
        }
    };

    return (
        <div className="p-4 space-y-4 overflow-y-auto h-full">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Disaster Dashboard</h1>
                <button
                    onClick={() => supabase.auth.signOut()}
                    className="text-sm text-red-600 font-medium"
                >
                    Sign Out
                </button>
            </div>

            {loading ? (
                <p>Loading alerts...</p>
            ) : alerts.length > 0 ? (
                alerts.map(alert => (
                    <div key={alert.id} className={`border-l-4 p-4 rounded shadow-sm ${alert.severity === 'High' ? 'bg-red-100 border-red-500 text-red-700' : 'bg-yellow-100 border-yellow-500 text-yellow-800'}`}>
                        <p className="font-bold">{alert.type} Alert - {alert.severity}</p>
                        <p>{alert.message}</p>
                        <p className="text-xs mt-1 font-semibold">Location: {alert.location}</p>
                    </div>
                ))
            ) : (
                <p className="text-green-600">No active alerts.</p>
            )}

            <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
                    <h2 className="font-semibold text-gray-700">Safe Shelters</h2>
                    <p className="text-3xl font-bold text-blue-600">3</p>
                    <p className="text-sm text-gray-500">Nearby</p>
                </div>
                <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
                    <h2 className="font-semibold text-gray-700">Responders</h2>
                    <p className="text-3xl font-bold text-green-600">12</p>
                    <p className="text-sm text-gray-500">Active</p>
                </div>
            </div>

            {/* Weather Risk Section */}
            {weather && (
                <div className="bg-blue-50 p-4 rounded-lg shadow border border-blue-200">
                    <h2 className="font-semibold text-blue-800 mb-2">Live Weather Risk ({weather.location})</h2>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                            <p className="text-gray-500">Rainfall (1h)</p>
                            <p className="font-bold text-gray-800">{weather.rainfall_1h} mm</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Wind Speed</p>
                            <p className="font-bold text-gray-800">{weather.wind_speed} m/s</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Risk Level</p>
                            <p className={`font-bold ${weather.risk_level === 'High' ? 'text-red-600' : weather.risk_level === 'Medium' ? 'text-orange-600' : 'text-green-600'}`}>
                                {weather.risk_level}
                            </p>
                        </div>
                        <div>
                            <p className="text-gray-500">Condition</p>
                            <p className="font-bold text-gray-800">{weather.condition}</p>
                        </div>
                    </div>
                    {weather.alerts.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-blue-200">
                            <p className="text-xs font-bold text-red-600">WARNINGS:</p>
                            <ul className="list-disc list-inside text-xs text-red-700">
                                {weather.alerts.map((alert, idx) => (
                                    <li key={idx}>{alert}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
                <h2 className="font-semibold mb-2">Recent Updates</h2>
                <ul className="space-y-2 text-sm text-gray-600">
                    <li className="border-b pb-1">10:00 AM - Fire contained in North Sector.</li>
                    <li className="border-b pb-1">09:30 AM - New shelter opened at City Hall.</li>
                    <li>09:00 AM - Emergency declared.</li>
                </ul>
            </div>
        </div>
    );
}
