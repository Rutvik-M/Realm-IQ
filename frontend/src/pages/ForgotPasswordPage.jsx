// Filename: src/pages/ForgotPasswordPage.jsx
import React, { useState } from 'react';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaSpinner, FaQuestionCircle } from 'react-icons/fa';
import { FaEnvelopeCircleCheck } from 'react-icons/fa6';

const ForgotPasswordPage = () => {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [messageSent, setMessageSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await api.post('/auth/forgot-password', { email });
            toast.info(response.data.message);
            setMessageSent(true);
        } catch (err) {
            // Even on error, we show a generic success message to prevent email enumeration attacks
            setMessageSent(true);
            console.error("Forgot password error:", err); // Log error for debugging, but don't expose failure to user
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-text-base flex flex-col justify-center items-center p-4 selection:bg-accent/30">
            <div className="w-full max-w-md rounded-2xl bg-surface/80 p-8 shadow-2xl backdrop-blur-xl border border-white/10">
                {messageSent ? (
                    <div className="text-center">
                        <FaEnvelopeCircleCheck className="mx-auto text-accent text-6xl mb-4" />
                        <h1 className="text-3xl font-bold text-text-base">
                            Check Your Email
                        </h1>
                        <p className="text-text-muted mt-4">
                            If an account with that email exists, a password reset link has been sent. Please check your inbox and spam folder.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="text-center mb-8">
                            <FaQuestionCircle className="mx-auto text-accent text-5xl mb-4" />
                            <h1 className="text-3xl font-bold text-text-base">
                                Forgot Your Password?
                            </h1>
                            <p className="text-text-muted mt-2">
                                No problem. Enter your email and we'll send you a reset link.
                            </p>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="relative">
                                <FaEnvelope className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                                <input 
                                    id="email" 
                                    type="email" 
                                    placeholder="Enter your email address"
                                    value={email} 
                                    onChange={(e) => setEmail(e.target.value)} 
                                    className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" 
                                    required 
                                />
                            </div>
                            <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 py-3 font-bold text-white transition-all duration-300 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed">
                                {loading && <FaSpinner className="animate-spin" />}
                                {loading ? 'Sending Link...' : 'Send Reset Link'}
                            </button>
                        </form>
                    </>
                )}
                <p className="text-center text-sm text-text-muted mt-8">
                    <Link to="/auth" className="font-semibold text-accent hover:underline">
                        Back to Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;