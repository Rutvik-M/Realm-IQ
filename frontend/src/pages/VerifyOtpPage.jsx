// Filename: src/pages/VerifyOtpPage.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { FaShieldAlt, FaSpinner } from 'react-icons/fa';

const VerifyOtpPage = () => {
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    
    const email = location.state?.email;

    useEffect(() => {
        if (!email) {
            toast.error("No email specified for verification.");
            navigate('/auth');
        }
    }, [email, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/auth/verify-otp', {
                email,
                otp,
            });
            toast.success('Account verified successfully! Please log in.');
            navigate('/auth');
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Invalid or expired OTP.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-text-base flex flex-col justify-center items-center p-4 selection:bg-accent/30">
            <div className="w-full max-w-md rounded-2xl bg-surface/80 p-8 shadow-2xl backdrop-blur-xl border border-white/10">
                <div className="text-center mb-8">
                    <FaShieldAlt className="mx-auto text-accent text-5xl mb-4" />
                    <h1 className="text-3xl font-bold text-text-base">
                        Verify Your Account
                    </h1>
                    <p className="text-text-muted mt-2">
                        An OTP has been sent to <strong className="text-text-base">{email}</strong>.
                    </p>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <label className="block text-sm font-medium mb-2 text-text-muted text-center" htmlFor="otp">
                            Enter the 6-Digit Code
                        </label>
                        <input
                            id="otp"
                            type="text"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                            className="w-full px-4 py-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300 text-center text-3xl font-mono tracking-[0.5em]"
                            required
                            maxLength="6"
                            pattern="\d{6}"
                            autoComplete="one-time-code"
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <button type="submit" disabled={loading || otp.length < 6} className="w-full flex items-center justify-center gap-2 py-3 font-bold text-white transition-all duration-300 rounded-lg bg-primary hover:bg-primary/90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed">
                            {loading && <FaSpinner className="animate-spin" />}
                            {loading ? 'Verifying...' : 'Verify Account'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default VerifyOtpPage;