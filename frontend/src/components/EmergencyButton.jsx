import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useLocation } from 'react-router-dom';

export default function EmergencyButton() {
    const [sending, setSending] = useState(false);
    const location = useLocation();

    if (location.pathname === '/chat') return null;

    const handleEmergency = async () => {
        if (!confirm("Are you sure you want to send an SOS?")) return;

        setSending(true);

        // Get location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                const { latitude, longitude } = position.coords;
                const { data: { user } } = await supabase.auth.getUser();

                try {
                    await fetch('http://localhost:8000/api/emergency', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            user_id: user?.id || "anonymous",
                            lat: latitude,
                            lng: longitude
                        })
                    });
                    alert("SOS Signal Sent! Help is on the way.");
                } catch (error) {
                    console.error("Error sending SOS:", error);
                    alert("Failed to send SOS. Please call 911.");
                } finally {
                    setSending(false);
                }
            }, () => {
                alert("Could not get location. SOS failed.");
                setSending(false);
            });
        } else {
            alert("Geolocation not supported.");
            setSending(false);
        }
    };

    return (
        <button
            onClick={handleEmergency}
            disabled={sending}
            className={`fixed bottom-20 right-4 w-16 h-16 rounded-full shadow-lg flex items-center justify-center z-50 transition-transform active:scale-95 ${sending ? 'bg-gray-500' : 'bg-red-600 animate-pulse'}`}
        >
            <span className="text-white font-bold text-xl">SOS</span>
        </button>
    );
}
