import React from 'react';
import { Home, Map, MessageSquare, Camera } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab }) {
    const tabs = [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'map', label: 'Map', icon: Map },
        { id: 'chat', label: 'Chat', icon: MessageSquare },
        { id: 'report', label: 'Report', icon: Camera },
    ];

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe">
            <div className="flex justify-around items-center h-16">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                            <span className="text-[10px] font-medium">{tab.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
