import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { FaArrowLeft, FaSpinner, FaVideo, FaRegCalendarCheck, FaClock } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const MyMeetingsPage = () => {
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
    const fetchMeetings = async () => {
      if (!user) return; 

      const endpoint = user.role === 'admin' ? '/meetings/created-by-me' : '/meetings/my-meetings';

      try {
        const response = await api.get(endpoint);
        setMeetings(response.data);
      } catch (err) {
        toast.error('Failed to load meetings.');
      } finally {
        setLoading(false);
      }
    };
    fetchMeetings();
  }, [user]);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex justify-center items-center gap-3">
                <FaSpinner className="animate-spin text-primary" size={32} />
                <span className="text-text-muted text-xl">Loading Meetings...</span>
            </div>
        );
    }
    
    // --- THIS IS THE FIX ---
    // Moved the dynamic text logic here to be used in the return statement
    const pageTitle = user?.role === 'admin' ? 'Meetings I Scheduled' : 'My Upcoming Meetings';
    const emptyMessage = user?.role === 'admin' ? 'You have not scheduled any upcoming meetings.' : 'You have no upcoming meetings.';

    return (
        <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
            <div className="max-w-4xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                        {pageTitle} {/* Use the dynamic title */}
                    </h1>
                    <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                        <FaArrowLeft /> Back to Dashboard
                    </Link>
                </header>

                <div className="space-y-6">
                    {meetings.length > 0 ? (
                        meetings.map(meeting => {
                            const meetingDate = new Date(meeting.scheduled_for + 'Z');
                            return (
                                <div key={meeting.id} className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6 transition-all duration-300 hover:border-accent/50 hover:shadow-2xl">
                                    <div className="text-center flex-shrink-0 bg-background rounded-lg p-4 w-full sm:w-auto">
                                        <p className="text-sm font-bold text-accent uppercase tracking-wider">{format(meetingDate, 'MMM')}</p>
                                        <p className="text-4xl font-bold text-text-base">{format(meetingDate, 'dd')}</p>
                                    </div>
                                    <div className="flex-grow">
                                        <h2 className="text-xl font-bold text-text-base">{meeting.title}</h2>
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 text-sm text-text-muted mt-2">
                                            <span className="flex items-center gap-2">
                                                <FaRegCalendarCheck />
                                                {format(meetingDate, 'eeee, MMMM d, yyyy')}
                                            </span>
                                            <span className="flex items-center gap-2">
                                                <FaClock />
                                                {format(meetingDate, 'h:mm a')}
                                            </span>
                                        </div>
                                    </div>
                                    <a 
                                        href={meeting.meeting_url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary text-white font-bold py-3 px-6 rounded-lg shadow-md hover:bg-primary/90 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
                                    >
                                        <FaVideo />
                                        Join Meeting
                                    </a>
                                </div>
                            );
                        })
                    ) : (
                        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center mt-8">
                            <FaRegCalendarCheck className="mx-auto h-16 w-16 text-accent/50" />
                            <h3 className="mt-4 text-xl font-semibold text-text-base">All Clear!</h3>
                            <p className="mt-2 text-md text-text-muted">{emptyMessage}</p> {/* Use the dynamic empty message */}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyMeetingsPage;
