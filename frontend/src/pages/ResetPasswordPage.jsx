// Filename: src/pages/ResetPasswordPage.jsx
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { FaKey, FaLock, FaSpinner } from 'react-icons/fa';

const ResetPasswordPage = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    useEffect(() => {
        if (!token) {
            toast.error("Invalid or missing reset token.");
            navigate('/auth');
        }
    }, [token, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        setLoading(true);
        try {
            await api.post('/auth/reset-password', { token, new_password: password });
            toast.success('Password reset successfully! You can now log in.');
            navigate('/auth');
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to reset password. The token may be invalid or expired.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-text-base flex flex-col justify-center items-center p-4 selection:bg-accent/30">
            <div className="w-full max-w-md rounded-2xl bg-surface/80 p-8 shadow-2xl backdrop-blur-xl border border-white/10">
                <div className="text-center mb-8">
                    <FaKey className="mx-auto text-accent text-5xl mb-4" />
                    <h1 className="text-3xl font-bold text-text-base">
                        Reset Your Password
                    </h1>
                    <p className="text-text-muted mt-2">
                        Choose a new, secure password for your account.
                    </p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="relative">
                        <FaLock className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                        <input 
                            id="password" 
                            type="password" 
                            placeholder="New Password"
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" 
                            required 
                        />
                    </div>
                    <div className="relative">
                         <FaLock className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                        <input 
                            id="confirmPassword" 
                            type="password" 
                            placeholder="Confirm New Password"
                            value={confirmPassword} 
                            onChange={(e) => setConfirmPassword(e.target.value)} 
                            className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" 
                            required 
                        />
                    </div>
                    <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 py-3 font-bold text-white transition-all duration-300 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed">
                        {loading && <FaSpinner className="animate-spin" />}
                        {loading ? 'Resetting...' : 'Reset Password'}
                    </button>
                </form>
                 <p className="text-center text-sm text-text-muted mt-8">
                    Remember your password now?
                    <Link to="/auth" className="font-semibold text-accent hover:underline ml-2">
                        Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default ResetPasswordPage;