// Filename: src/components/ThemeToggle.jsx
import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { FaMoon, FaPalette, FaSun } from 'react-icons/fa';

const ThemeToggle = () => {
    const { theme, toggleTheme } = useTheme();

    // This map defines the icon and tooltip for the *next* theme in the cycle.
    const themeCycle = {
        dark: {
            icon: <FaPalette className="h-5 w-5" />,
            label: "Switch to Colorful Theme"
        },
        colorful: {
            icon: <FaSun className="h-5 w-5" />,
            label: "Switch to Descent Theme"
        },
        descent: {
            icon: <FaMoon className="h-5 w-5" />,
            label: "Switch to Dark Theme"
        }
    };

    const currentCycle = themeCycle[theme] || themeCycle.descent;

    return (
        <div className="relative group">
            <button
                onClick={toggleTheme}
                className="p-3 rounded-full bg-surface/80 backdrop-blur-xl border border-white/10 text-text-muted hover:text-accent hover:border-accent/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-all duration-300 transform active:rotate-90 active:scale-90"
                aria-label={currentCycle.label}
            >
                {currentCycle.icon}
            </button>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-text-base text-background text-xs font-semibold rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {currentCycle.label}
            </div>
        </div>
    );
};

export default ThemeToggle;