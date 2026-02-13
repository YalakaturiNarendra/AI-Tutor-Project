import React from 'react';
import { AcademicCapIcon, BookOpenIcon, ArrowPathIcon, SparklesIcon } from './Icons.jsx';

// New Icon for Logout
const LogoutIcon = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
    </svg>
);

export default function Sidebar({ currentView, setView, onLogout }) {
    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: BookOpenIcon, action: () => setView('dashboard') },
        { id: 'revision', label: 'Revision Hub', icon: ArrowPathIcon, action: () => setView('revision') },
    ];

    return (
        <nav className="w-20 md:w-64 bg-gray-900 border-r border-gray-800 p-6 flex flex-col h-screen sticky top-0">
            {/* Logo Area */}
            <div className="flex items-center gap-3 mb-12 px-2">
                <div className="bg-indigo-600 p-2 rounded-xl shadow-[0_0_15px_rgba(79,70,229,0.5)]">
                    <AcademicCapIcon className="h-6 w-6 text-white" />
                </div>
                <h1 className="text-xl font-black text-white tracking-tighter hidden md:block">
                    AI<span className="text-indigo-500">Tutor</span>
                </h1>
            </div>

            {/* Navigation Links */}
            <ul className="space-y-2 flex-grow">
                {navItems.map((item) => {
                    const isActive = currentView === item.id;
                    const Icon = item.icon;
                    return (
                        <li key={item.id}>
                            <button 
                                onClick={item.action} 
                                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-bold transition-all duration-200 group ${
                                    isActive 
                                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' 
                                    : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50 border border-transparent'
                                }`}
                            >
                                <Icon className={`h-6 w-6 transition-transform ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                                <span className="hidden md:block tracking-wide">{item.label}</span>
                                {isActive && (
                                    <div className="hidden md:block ml-auto w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_#6366f1]" />
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>

            {/* Bottom Section: Connection & Logout */}
            <div className="space-y-6 pt-6 border-t border-gray-800">
                {/* msi Status Indicator */}
                <div className="hidden md:flex items-center gap-3 px-4 py-3 bg-gray-800/30 rounded-2xl border border-gray-800">
                    <div className="relative">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <div className="absolute inset-0 w-2 h-2 bg-green-500 rounded-full animate-ping opacity-75" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none">Engine</span>
                        <span className="text-xs font-bold text-gray-300">msi_connected</span>
                    </div>
                    <SparklesIcon className="h-3 w-3 text-indigo-400 ml-auto" />
                </div>

                <button 
                    onClick={onLogout} 
                    className="w-full flex items-center gap-4 px-4 py-3 text-gray-500 hover:text-red-400 hover:bg-red-500/5 rounded-xl font-bold transition-all group"
                >
                    <LogoutIcon className="h-6 w-6 transition-colors" />
                    <span className="hidden md:block">Terminate Session</span>
                </button>
            </div>
        </nav>
    );
}