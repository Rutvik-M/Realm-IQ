// Filename: src/components/NotificationBell.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { Link } from 'react-router-dom';
import { formatRelative } from 'date-fns';
import { FaBell, FaBellSlash } from 'react-icons/fa';

const NotificationBell = () => {
    const { notifications, unreadCount, markAsRead, clearAllNotifications } = useNotifications();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const handleToggle = () => {
        setIsOpen(!isOpen);
        if (!isOpen && unreadCount > 0) {
            // Delay marking as read slightly for a better UX
            setTimeout(() => markAsRead(), 1000);
        }
    };

    const handleClear = () => {
        clearAllNotifications();
        setIsOpen(false); // Close the dropdown after clearing
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button onClick={handleToggle} aria-label="Toggle Notifications" className="relative p-2.5 rounded-full text-text-muted hover:bg-background hover:text-text-base transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <FaBell className="h-5 w-5" />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center ring-2 ring-surface">
                        {unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 origin-top-right animate-scaleIn">
                    <div className="flex justify-between items-center p-4 border-b border-white/10">
                        <h3 className="font-bold text-text-base">Notifications</h3>
                        {notifications.length > 0 && (
                            <button onClick={handleClear} className="text-xs font-semibold text-accent hover:underline">
                                Clear All
                            </button>
                        )}
                    </div>
                    <ul className="max-h-96 overflow-y-auto">
                        {notifications.length > 0 ? (
                            notifications.map(notif => (
                                <li key={notif.id} className="border-b border-white/10 last:border-b-0">
                                    <Link to={notif.link || '#'} onClick={() => setIsOpen(false)} className="block p-4 hover:bg-background/50 transition-colors">
                                        <div className="flex items-start gap-3">
                                            {/* --- THIS IS THE FIX --- */}
                                            {/* Create a fixed-width container for the dot to ensure alignment */}
                                            <div className="w-2 flex-shrink-0 mt-1.5">
                                                {!notif.is_read && (
                                                    <div className="h-2 bg-accent rounded-full animate-pulse"></div>
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-sm text-text-base">{notif.message}</p>
                                                <p className="text-xs text-text-muted mt-1">
                                                    {formatRelative(new Date(notif.timestamp + 'Z'), new Date())}
                                                </p>
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            ))
                        ) : (
                            <li className="p-10 text-center text-text-muted">
                                <FaBellSlash className="mx-auto h-12 w-12 text-accent/50" />
                                <p className="mt-4 font-semibold">All caught up!</p>
                                <p className="text-sm">You have no new notifications.</p>
                            </li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;