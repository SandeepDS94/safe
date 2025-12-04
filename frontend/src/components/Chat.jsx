import React, { useState, useEffect, useRef } from 'react';
import { Send, MapPin } from 'lucide-react';
import { supabase } from '../supabaseClient';

export default function Chat() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        fetchMessages();

        const subscription = supabase
            .channel('public:messages')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
                setMessages(prev => [...prev, payload.new]);
                scrollToBottom();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchMessages = async () => {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .order('created_at', { ascending: true });

        if (!error) setMessages(data);
    };

    const handleSend = async () => {
        if (!input.trim()) return;

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            alert("You must be logged in to send messages.");
            return;
        }

        const { error } = await supabase
            .from('messages')
            .insert([
                {
                    content: input,
                    user_id: user.id,
                    sender_id: user.id, // Added to satisfy database constraint
                    receiver_id: user.id, // Added to satisfy database constraint
                    is_responder: false
                }
            ]);

        if (error) {
            console.error("Error sending message", error);
            alert(`Failed to send message: ${error.message}`);
        } else {
            setInput("");
            fetchMessages(); // Manually refresh to show sent message immediately
            // Simulate Responder Reply
            setTimeout(() => simulateResponse(user.id), 500);
        }
    };

    const handleShareLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    const locationMessage = `My Location: ${latitude}, ${longitude} - https://www.google.com/maps?q=${latitude},${longitude}`;

                    const { data: { user } } = await supabase.auth.getUser();

                    if (!user) {
                        alert("You must be logged in to share location.");
                        return;
                    }

                    const { error } = await supabase
                        .from('messages')
                        .insert([
                            {
                                content: locationMessage,
                                user_id: user.id,
                                sender_id: user.id, // Added to satisfy database constraint
                                receiver_id: user.id, // Added to satisfy database constraint
                                is_responder: false
                            }
                        ]);

                    if (error) {
                        console.error("Error sharing location", error);
                        alert(`Failed to share location: ${error.message}`);
                    } else {
                        fetchMessages(); // Manually refresh
                        setTimeout(() => simulateResponse(user.id), 500);
                    }
                },
                (error) => {
                    console.error("Error getting location", error);
                    alert(`Unable to retrieve your location: ${error.message}`);
                }
            );
        } else {
            alert("Geolocation is not supported by this browser.");
        }
    };

    const simulateResponse = async (userId) => {
        const responses = [
            "Stay calm. Help is on the way.",
            "Please share your exact location.",
            "We have received your SOS.",
            "Are you in a safe place?",
            "Emergency services have been notified."
        ];
        const randomResponse = responses[Math.floor(Math.random() * responses.length)];

        // For simulation, we use the user's ID as sender/receiver to satisfy constraints
        // In a real app, sender_id would be the responder's ID
        const { error } = await supabase
            .from('messages')
            .insert([
                {
                    content: randomResponse,
                    user_id: userId,
                    sender_id: userId,
                    receiver_id: userId,
                    is_responder: true
                }
            ]);

        if (error) {
            console.error("Error simulating response", error);
            alert(`Failed to receive reply: ${error.message}`);
        } else {
            fetchMessages(); // Manually refresh to show reply
        }
    };

    return (
        <div className="flex flex-col h-full">
            <div className="bg-white p-4 shadow-sm border-b">
                <h1 className="font-bold text-lg">Emergency Chat</h1>
                <p className="text-xs text-green-600">● Connected to Responder</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${!msg.is_responder ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-3 rounded-lg ${!msg.is_responder ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-800'}`}>
                            {msg.content}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-white border-t flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 border border-gray-300 rounded-full px-4 py-2 focus:outline-none focus:border-blue-500"
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                />
                <button onClick={handleShareLocation} className="bg-green-600 text-white p-2 rounded-full hover:bg-green-700" title="Share Location">
                    <MapPin size={20} />
                </button>
                <button onClick={handleSend} className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700">
                    <Send size={20} />
                </button>
            </div>
        </div>
    );
}
