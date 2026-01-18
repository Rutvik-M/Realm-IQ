import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { FaArrowLeft, FaSpinner, FaUserSlash } from 'react-icons/fa';

const UserProfilePage = () => {
    const { userId } = useParams();
    const { user: currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUserData = async () => {
            setLoading(true);
            try {
                const profileRes = await api.get(`/users/${userId}`);
                setProfile(profileRes.data);

                if (currentUser?.role === 'admin') {
                    const tasksRes = await api.get(`/users/${userId}/tasks`);
                    setTasks(tasksRes.data);
                }
            } catch (err) {
                toast.error("Failed to load user data.");
                setProfile(null);
            } finally {
                setLoading(false);
            }
        };
        fetchUserData();
    }, [userId, currentUser?.role]);
    
    // This helper function determines the correct image source URL
    // Your function is great because it handles cloud URLs and fallbacks.
    const getProfilePhotoSrc = (path, name) => {
        const fallback = `https://ui-avatars.com/api/?name=${name}&background=random&color=fff`;
        if (!path) {
            return fallback;
        }
        // If the path is already a full URL (from Firebase/Cloudinary), use it directly
        if (path.startsWith('http')) {
            return path;
        }
        // Fallback for any old/local paths (can be removed later)
        return `http://127.0.0.1:8000/${path.replace('./', '')}`;
    };

    const roleStyles = {
        admin: "bg-accent/20 text-accent",
        staff: "bg-primary/20 text-primary",
    };

    const statusStyles = {
        'Pending': "bg-yellow-400/20 text-yellow-400",
        'In Progress': "bg-primary/20 text-primary",
        'Completed': "bg-accent/20 text-accent",
        'Needs Review': "bg-orange-400/20 text-orange-400",
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex justify-center items-center gap-3">
                <FaSpinner className="animate-spin text-primary" size={32} />
                <span className="text-text-muted text-xl">Loading User Profile...</span>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen bg-background flex flex-col justify-center items-center gap-4 text-center p-4">
                 <FaUserSlash className="h-24 w-24 text-red-500/50" />
                 <h2 className="text-3xl font-bold text-text-base">User Not Found</h2>
                 <p className="text-text-muted max-w-md">The profile you are looking for does not exist or could not be loaded. Please check the ID and try again.</p>
                 <Link to="/dashboard" className="flex items-center gap-2 mt-4 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                     <FaArrowLeft /> Back to Dashboard
                 </Link>
             </div>
        );
    }

    // --- Calculate stats for the user being viewed ---
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status === 'Completed').length;
    const completionRate = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;


    return (
        <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
            <div className="max-w-4xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                        User Profile
                    </h1>
                    <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                        <FaArrowLeft /> Back to Dashboard
                    </Link>
                </header>

                <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 sm:p-8 mb-8 flex flex-col sm:flex-row items-center gap-6">
                    <img 
                        src={getProfilePhotoSrc(profile.profile_photo_path, profile.full_name)}
                        alt="Profile"
                        className="w-32 h-32 rounded-full object-cover ring-4 ring-accent/50"
                    />
                    <div className="text-center sm:text-left">
                        <h2 className="text-3xl font-bold text-text-base">{profile.full_name}</h2>
                        <p className="text-text-muted mt-1">{profile.email}</p>
                        <span className={`inline-block mt-3 px-3 py-1 text-sm font-semibold rounded-full capitalize ${roleStyles[profile.role] || 'bg-gray-500/20 text-gray-300'}`}>
                            {profile.role}
                        </span>
                    </div>
                </div>
                
                {currentUser?.role === 'admin' && (
                    <>
                        {/* --- ADDED THIS SECTION --- */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 text-center">
                                <h3 className="text-lg font-semibold text-text-muted">Total Tasks Assigned</h3>
                                <p className="text-4xl font-bold text-primary mt-2">{totalTasks}</p>
                            </div>
                            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 text-center">
                                <h3 className="text-lg font-semibold text-text-muted">Completed Tasks</h3>
                                <p className="text-4xl font-bold text-accent mt-2">{completedTasks}</p>
                            </div>
                            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 text-center">
                                <h3 className="text-lg font-semibold text-text-muted">Completion Rate</h3>
                                <p className="text-4xl font-bold text-text-base mt-2">{completionRate}%</p>
                            </div>
                        </div>

                        {/* --- END OF ADDED SECTION --- */}

                        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
                            <h2 className="text-2xl font-bold text-text-base p-6 border-b border-white/10">
                                Assigned Tasks ({tasks.length})
                            </h2>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-left">
                                    <thead className="border-b border-white/10">
                                        <tr>
                                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase">Task Title</th>
                                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase">Status</th>
                                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase">Due Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tasks.length > 0 ? (
                                            tasks.map(task => (
                                                <tr key={task._id} className="border-b border-white/10 last:border-b-0 hover:bg-background/50 transition-colors">
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-base">{task.title}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${statusStyles[task.status] || 'bg-gray-500/20 text-gray-300'}`}>{task.status}</span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">{new Date(task.due_date + 'Z').toLocaleString()}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="3" className="text-center py-10 text-text-muted">No tasks assigned to this user.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default UserProfilePage;

