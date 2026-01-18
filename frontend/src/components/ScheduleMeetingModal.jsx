// Filename: src/components/ScheduleMeetingModal.jsx
import React, { useState } from 'react';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { FaTimes, FaSpinner, FaPen, FaLink, FaCalendar, FaUsers, FaVideo } from 'react-icons/fa';

const ScheduleMeetingModal = ({ isOpen, onClose, staffList }) => {
    const [title, setTitle] = useState('');
    const [meetingUrl, setMeetingUrl] = useState('');
    const [scheduledFor, setScheduledFor] = useState('');
    const [attendees, setAttendees] = useState([]);
    const [loading, setLoading] = useState(false);

    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const localDateTime = now.toISOString().slice(0, 16);

    const handleAttendeeChange = (e) => {
        const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
        setAttendees(selectedOptions);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const isoDateTime = new Date(scheduledFor).toISOString();
            await api.post('/meetings/', {
                title,
                meeting_url: meetingUrl,
                scheduled_for: isoDateTime,
                attendees,
            });
            toast.success("Meeting scheduled successfully!");
            setTitle('');
            setMeetingUrl('');
            setScheduledFor('');
            setAttendees([]);
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.detail?.[0]?.msg || err.response?.data?.detail || "Failed to schedule meeting.");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
            <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-lg animate-scaleIn flex flex-col">
                <div className="flex justify-between items-center p-6 border-b border-white/10">
                    <h2 className="text-2xl font-bold text-text-base flex items-center gap-3">
                        <FaVideo />
                        Schedule a New Meeting
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-background transition-colors">
                        <FaTimes className="text-text-muted"/>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
                        <div className="relative">
                            <FaPen className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="text" placeholder="Meeting Title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50" required />
                        </div>
                        <div className="relative">
                            <FaLink className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="url" placeholder="Meeting URL (Zoom, Google Meet, etc.)" name="meetingUrl" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50" required />
                        </div>
                        <div className="relative">
                            <FaCalendar className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="datetime-local" name="scheduledFor" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} min={localDateTime} className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50" required />
                        </div>
                        <div>
                            <label htmlFor="attendees" className="block text-sm font-medium text-text-muted mb-2">Invite Staff (Hold Ctrl or Cmd to select multiple)</label>
                            <div className="relative">
                                <FaUsers className="absolute top-6 left-4 -translate-y-1/2 text-text-muted" />
                                <select
                                    multiple
                                    name="attendees"
                                    id="attendees"
                                    value={attendees}
                                    onChange={handleAttendeeChange}
                                    className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 h-32"
                                    required
                                >
                                    {staffList.map(staff => (
                                        <option key={staff._id} value={staff._id} className="p-2">{staff.full_name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 p-6 border-t border-white/10">
                        <button type="button" onClick={onClose} className="bg-surface hover:bg-surface/80 text-text-base font-bold py-2 px-6 rounded-lg transition-colors">Cancel</button>
                        <button type="submit" disabled={loading} className="flex items-center gap-2 bg-accent text-white font-bold py-2 px-6 rounded-lg hover:bg-accent/90 transition-all disabled:opacity-60">
                            {loading && <FaSpinner className="animate-spin" />}
                            {loading ? 'Scheduling...' : 'Schedule Meeting'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ScheduleMeetingModal;