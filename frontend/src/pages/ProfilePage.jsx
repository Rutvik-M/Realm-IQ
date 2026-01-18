import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/axios';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaSpinner, FaLock, FaUpload, FaTasks, FaCheckDouble, FaPercentage } from 'react-icons/fa';

const ProfilePage = () => {
    const { user, updateUser } = useAuth();
    const [stats, setStats] = useState({ total_tasks: 0, completed_tasks: 0 });
    const [loading, setLoading] = useState(true);
    
    const [passwordData, setPasswordData] = useState({ current_password: '', new_password: '' });
    const [selectedFile, setSelectedFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        if (user) {
            // --- FIX 1: Only fetch stats if the user is 'staff' ---
            if (user.role === 'staff') {
                api.get('/users/me/stats')
                    .then(response => {
                        setStats(response.data);
                    })
                    .catch(() => {
                        toast.error('Could not load user statistics.');
                    })
                    .finally(() => {
                        setLoading(false);
                    });
            } else {
                // If user is an admin, just stop loading
                setLoading(false);
            }
        }
    }, [user]);

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        try {
            await api.post('/users/me/change-password', passwordData);
            toast.success('Password changed successfully!');
            setPasswordData({ current_password: '', new_password: '' });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to change password.');
        }
    };
    
    const handlePhotoUpload = async () => {
        if (!selectedFile) return;
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            const response = await api.post('/users/me/upload-photo', formData);
            updateUser(response.data); // Update user in context with new photo path
            toast.success('Profile photo updated!');
            setSelectedFile(null);
        } catch (err) {
            toast.error('Failed to upload photo.');
        } finally {
            setIsUploading(false);
        }
    };

    // This useEffect is a neat pattern to auto-upload on select
    useEffect(() => {
        if (selectedFile) {
            handlePhotoUpload();
        }
    }, [selectedFile]);

    if (loading || !user) {
        return (
            <div className="min-h-screen bg-background flex justify-center items-center gap-3">
                <FaSpinner className="animate-spin text-primary" size={32} />
                <span className="text-text-muted text-xl">Loading Profile...</span>
            </div>
        );
    }
    
    // --- FIX 2: This helper function now correctly uses the 'user' object ---
    const getProfilePhotoSrc = () => {
        const fallback = `https://ui-avatars.com/api/?name=${user.full_name}&background=random&color=fff`;
        if (!user.profile_photo_path) {
            return fallback;
        }
        if (user.profile_photo_path.startsWith('http')) {
            return user.profile_photo_path;
        }
        // Fallback for any old/local paths (can be removed later)
        return `http://127.0.0.1:8000/${user.profile_photo_path.replace('./', '')}`;
    };

    const completionRate = stats.total_tasks > 0 ? ((stats.completed_tasks / stats.total_tasks) * 100).toFixed(1) : 0;

    return (
        <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
            <div className="max-w-4xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                        My Profile
                    </h1>
                    <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                        <FaArrowLeft /> Back to Dashboard
                    </Link>
                </header>

                <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 sm:p-8 mb-8 flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative group">
                        <img 
                            src={getProfilePhotoSrc()} // Fixed: No arguments needed
                            alt="Profile"
                            className="w-32 h-32 rounded-full object-cover ring-4 ring-accent/50 group-hover:ring-accent transition-all"
                        />
                        <label htmlFor="photo-upload" className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                            <FaUpload size={24} />
                            <input id="photo-upload" type="file" accept="image/*" onChange={(e) => setSelectedFile(e.target.files[0])} className="hidden" />
                        </label>
                        {isUploading && (
                             <div className="absolute inset-0 bg-black/70 rounded-full flex items-center justify-center text-white">
                                 <FaSpinner className="animate-spin" size={24}/>
                             </div>
                        )}
                    </div>
                    <div className="text-center sm:text-left">
                        <h2 className="text-3xl font-bold text-text-base">{user.full_name}</h2>
                        <p className="text-text-muted mt-1">{user.email}</p>
                    </div>
                </div>
                
                {/* --- FIX 3: This whole block is now conditional --- */}
                {/* Only show performance stats if the user is 'staff' */}
                {user.role === 'staff' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center">
                            <FaTasks className="text-primary text-3xl mx-auto mb-2" />
                            <h3 className="text-lg font-semibold text-text-muted">Total Tasks</h3>
                            <p className="text-4xl font-bold text-text-base mt-1">{stats.total_tasks}</p>
                        </div>
                        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center">
                            <FaCheckDouble className="text-accent text-3xl mx-auto mb-2" />
                            <h3 className="text-lg font-semibold text-text-muted">Completed Tasks</h3>
                            <p className="text-4xl font-bold text-text-base mt-1">{stats.completed_tasks}</p>
                        </div>
                        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center">
                            <FaPercentage className="text-green-400 text-3xl mx-auto mb-2" />
                            <h3 className="text-lg font-semibold text-text-muted">Completion Rate</h3>
                            <p className="text-4xl font-bold text-text-base mt-1">{completionRate}%</p>
                        </div>
                    </div>
                )}

                <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 sm:p-8">
                    <h2 className="text-2xl font-bold text-text-base mb-6">Change Password</h2>
                    <form onSubmit={handlePasswordChange} className="space-y-6 max-w-md">
                        <div className="relative">
                            <FaLock className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="password" placeholder="Current Password" value={passwordData.current_password} onChange={(e) => setPasswordData({...passwordData, current_password: e.target.value})} className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" required />
                        </div>
                        <div className="relative">
                            <FaLock className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="password" placeholder="New Password" value={passwordData.new_password} onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})} className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50" required />
                        </div>
                        <div>
                             <button type="submit" className="flex items-center justify-center gap-2 bg-primary text-white font-bold py-3 px-6 rounded-lg shadow-md hover:bg-primary/90 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]">
                                 Save Changes
                             </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;

