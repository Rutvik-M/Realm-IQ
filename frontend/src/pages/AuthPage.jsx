// Filename: src/pages/AuthPage.jsx
import React, { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { Link, useNavigate } from 'react-router-dom'; // <-- FIX 1: Import useNavigate
import { toast } from 'react-toastify';
import { FaUser, FaEnvelope, FaLock } from 'react-icons/fa';

const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login, signup } = useAuth();
    const navigate = useNavigate(); // <-- FIX 2: Initialize the navigate function

    const toggleFormType = useCallback(() => {
        setIsLogin(prev => !prev);
        setError('');
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (isLogin) {
            try {
                await login(email, password);
                // On successful login, AuthProvider context will handle navigation
            } catch (err) {
                const errorMessage = err.response?.data?.detail || 'An unexpected error occurred.';
                setError(errorMessage);
                toast.error(errorMessage);
                setLoading(false); // Stop loading on login failure
            }
        } else {
            // Signup Logic
            try {
                await signup(email, password, name);
                toast.success('Registration successful! Please check your email to verify your account.');
                
                // This line will now work correctly
                navigate('/verify-otp', { state: { email: email } });
            } catch (err) {
                const errorMessage = err.response?.data?.detail || 'An unexpected error occurred during sign up.';
                setError(errorMessage);
                toast.error(errorMessage);
            } finally {
                setLoading(false);
            }
        }
    };
    
    return (
        <div className="min-h-screen bg-background text-text-base flex flex-col justify-center items-center p-4 selection:bg-accent/30">
            <div className="absolute top-6 right-6">
                <ThemeToggle />
            </div>

            <div className="w-full max-w-md rounded-2xl bg-surface/80 p-8 shadow-2xl backdrop-blur-xl border border-white/10">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-2">
                        Realm IQ
                    </h1>
                    <p className="text-text-muted">
                        {isLogin ? 'Welcome back to the realm!' : 'Join the adventure'}
                    </p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    {!isLogin && (
                        <div className="relative">
                            <FaUser className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input 
                                id="fullName" 
                                type="text" 
                                value={name} 
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Full Name"
                                className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" 
                                required 
                            />
                        </div>
                    )}
                    
                    <div className="relative">
                        <FaEnvelope className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                        <input 
                            id="email" 
                            type="email" 
                            value={email} 
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Email Address"
                            className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" 
                            required 
                        />
                    </div>
                    
                    <div className="relative">
                        <FaLock className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                        <input 
                            id="password" 
                            type="password" 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password"
                            className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" 
                            required 
                        />
                    </div>

                    {isLogin && (
                        <div className="text-right text-sm">
                            <Link to="/forgot-password" className="font-semibold text-accent hover:underline focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface focus:ring-accent rounded">
                                Forgot Password?
                            </Link>
                        </div>
                    )}
                    
                    {error && (
                        <div role="alert" className="text-center text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <button 
                            type="submit" 
                            disabled={loading} 
                            className="w-full py-3 font-bold text-white transition-all duration-300 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
                        </button>
                    </div>
                </form>
                
                <p className="text-center text-sm text-text-muted mt-8">
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}
                    <button 
                        onClick={toggleFormType} 
                        className="font-semibold text-accent hover:underline ml-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface focus:ring-accent rounded"
                    >
                        {isLogin ? 'Sign Up' : 'Sign In'}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default AuthPage;