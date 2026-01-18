// Filename: src/context/ThemeContext.jsx
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';

const THEMES = ['dark', 'colorful', 'descent'];
const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    // Ensure the saved theme is one of the valid themes, otherwise default to the first one.
    return savedTheme && THEMES.includes(savedTheme) ? savedTheme : THEMES[0];
  });

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Clean up all possible theme classes
    root.classList.remove(...THEMES);
    
    // Add the current theme class
    root.classList.add(theme);

    // Save the new theme to localStorage
    localStorage.setItem('theme', theme);
  }, [theme]);
  
  const toggleTheme = useCallback(() => {
    setThemeState(prevTheme => {
      const currentIndex = THEMES.indexOf(prevTheme);
      const nextIndex = (currentIndex + 1) % THEMES.length;
      return THEMES[nextIndex];
    });
  }, []);

  // Directly setting the theme
  const setTheme = (themeName) => {
    if (THEMES.includes(themeName)) {
      setThemeState(themeName);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};