// Filename: src/pages/SearchResultsPage.jsx
import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaSpinner, FaSearchMinus, FaUser, FaTasks } from 'react-icons/fa';

const SearchResultsPage = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('query');
    const [results, setResults] = useState({ users: [], tasks: [] });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!query) {
            setLoading(false);
            return;
        }

        setLoading(true);
        api.get(`/search?query=${query}`)
            .then(response => {
                setResults(response.data);
            })
            .catch(() => {
                toast.error('Failed to fetch search results.');
            })
            .finally(() => {
                setLoading(false);
            });
    }, [query]);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex justify-center items-center gap-3">
                <FaSpinner className="animate-spin text-primary" size={32} />
                <span className="text-text-muted text-xl">Searching...</span>
            </div>
        );
    }

    const noResults = results.users.length === 0 && results.tasks.length === 0;

    return (
        <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
            <div className="max-w-4xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                        Results for "{query}"
                    </h1>
                    <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                        <FaArrowLeft /> Back to Dashboard
                    </Link>
                </header>

                {noResults ? (
                    <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center mt-8">
                        <FaSearchMinus className="mx-auto h-16 w-16 text-accent/50" />
                        <h3 className="mt-4 text-xl font-semibold text-text-base">No Results Found</h3>
                        <p className="mt-2 text-md text-text-muted">We couldn't find anything matching your search. Please try again with different keywords.</p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {results.users.length > 0 && (
                            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
                                <h2 className="text-2xl font-bold text-text-base p-6 border-b border-white/10">
                                    Found Users ({results.users.length})
                                </h2>
                                <ul className="divide-y divide-white/10">
                                    {results.users.map(user => (
                                        <li key={user._id}>
                                            <Link to={`/profile/${user._id}`} className="flex items-center gap-4 p-4 hover:bg-background/50 transition-colors">
                                                <img 
                                                    src={user.profile_photo_path || `https://ui-avatars.com/api/?name=${user.full_name}&background=random&color=fff`} 
                                                    alt={user.full_name}
                                                    className="w-12 h-12 rounded-full object-cover ring-2 ring-accent/50"
                                                />
                                                <div>
                                                    <p className="font-bold text-text-base">{user.full_name}</p>
                                                    <p className="text-sm text-text-muted">{user.email}</p>
                                                </div>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {results.tasks.length > 0 && (
                             <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
                                <h2 className="text-2xl font-bold text-text-base p-6 border-b border-white/10">
                                    Found Tasks ({results.tasks.length})
                                </h2>
                                <ul className="divide-y divide-white/10">
                                    {results.tasks.map(task => (
                                        <li key={task._id} className="p-4">
                                            <div className="flex items-start gap-4">
                                                <div className="mt-1 flex-shrink-0 text-primary"><FaTasks /></div>
                                                <div>
                                                    <p className="font-bold text-text-base">{task.title}</p>
                                                    <p className="text-sm text-text-muted mt-1">{task.description}</p>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SearchResultsPage;