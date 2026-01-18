// Filename: src/components/SearchBar.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';

const SearchBar = () => {
    const [query, setQuery] = useState('');
    const [isExpanded, setIsExpanded] = useState(false);
    const navigate = useNavigate();
    const searchRef = useRef(null);
    const inputRef = useRef(null);

    // Automatically focus the input when the bar expands
    useEffect(() => {
        if (isExpanded) {
            inputRef.current?.focus();
        }
    }, [isExpanded]);

    // Collapse the search bar when clicking outside of it
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setIsExpanded(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        if (query.trim()) {
            navigate(`/search?query=${query.trim()}`);
            setIsExpanded(false); // Collapse after search
        }
    };

    return (
        <div ref={searchRef} className="relative flex items-center justify-end">
            <form onSubmit={handleSearch} className="relative">
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onBlur={() => { if(!query) setIsExpanded(false) }} // Collapse if input is empty and loses focus
                    placeholder="Search..."
                    aria-label="Search tasks or users"
                    className={`h-10 pl-5 pr-12 bg-background border-2 border-surface rounded-full outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-300 ease-in-out placeholder:text-text-muted
                        ${isExpanded ? 'w-64 opacity-100' : 'w-0 opacity-0'}`
                    }
                />
                 {/* This button is always present but hidden when collapsed for accessibility */}
                <button
                    type="button"
                    onClick={() => setIsExpanded(true)}
                    aria-label="Open search bar"
                    className={`absolute right-0 top-0 h-10 w-10 flex items-center justify-center text-text-muted rounded-full hover:bg-surface/50 transition-colors ${isExpanded ? 'pointer-events-none' : ''}`}
                >
                    <FaSearch />
                </button>
            </form>
        </div>
    );
};

export default SearchBar;