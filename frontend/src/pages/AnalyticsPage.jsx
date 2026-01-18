import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaTasks, FaCheckDouble, FaHourglassHalf, FaSpinner, FaTimes } from 'react-icons/fa';

// Define colors for the chart slices
const PIE_COLORS = {
  Pending: 'rgb(var(--color-primary))',
  'In Progress': '#f59e0b', // A distinct amber/orange
  Completed: 'rgb(var(--color-accent))',
};

// --- Sub-components for better organization ---

const StatCard = ({ title, value, icon, onClick, colorClass }) => (
    <div
        onClick={onClick}
        className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center cursor-pointer group transition-all duration-300 hover:border-accent/50 hover:-translate-y-1"
    >
        <div className="flex items-center justify-center gap-4">
            <div className={`text-3xl ${colorClass}`}>{icon}</div>
            <div>
                <h2 className="text-lg font-semibold text-text-muted group-hover:text-text-base transition-colors">{title}</h2>
                <p className={`text-5xl font-bold ${colorClass} mt-1`}>{value}</p>
            </div>
        </div>
    </div>
);

const StaffPerformanceTable = ({ performanceData }) => {
    if (!performanceData || performanceData.length === 0) {
        return (
            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 text-center mt-8">
                <p className="text-text-muted">No staff performance data available.</p>
            </div>
        );
    }

    return (
        <div className="mt-8 bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
            <h2 className="text-2xl font-bold text-text-base p-6 border-b border-white/10">Staff Performance</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full text-left">
                    <thead className="border-b border-white/10">
                        <tr>
                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase">Staff Member</th>
                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase text-center">Total</th>
                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase text-center">Completed</th>
                            <th className="px-6 py-4 text-sm font-semibold text-text-muted uppercase">Completion Rate</th>
                        </tr>
                    </thead>
                    <tbody>
                        {performanceData.map((staff) => {
                            const completionRate = staff.total_tasks > 0 ? ((staff.completed_tasks / staff.total_tasks) * 100) : 0;
                            return (
                                <tr key={staff.staff_id} className="border-b border-white/10 last:border-b-0 hover:bg-background/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-text-base">
                                            <Link to={`/profile/${staff.staff_id}`} className="hover:text-accent transition-colors">{staff.full_name}</Link>
                                        </div>
                                        <div className="text-xs text-text-muted">{staff.email}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted text-center">{staff.total_tasks}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted text-center">{staff.completed_tasks}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">
                                        <div className="flex items-center gap-2">
                                            <div className="w-full bg-background rounded-full h-2.5">
                                                <div className="bg-gradient-to-r from-primary to-accent h-2.5 rounded-full" style={{ width: `${completionRate}%` }}></div>
                                            </div>
                                            <span className="font-semibold text-text-base">{completionRate.toFixed(1)}%</span>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const TaskListModal = ({ isOpen, onClose, title, tasks, isLoading, getUserName }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
            <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-4xl animate-scaleIn flex flex-col">
                <div className="flex justify-between items-center p-6 border-b border-white/10">
                    <h2 className="text-2xl font-bold text-text-base">{title}</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-background transition-colors text-text-muted hover:text-text-base">
                        <FaTimes size={20} />
                    </button>
                </div>
                <div className="max-h-[70vh] overflow-y-auto p-6">
                    {isLoading ? (
                        <div className="flex justify-center items-center py-12 gap-3"><FaSpinner className="animate-spin text-primary" size={24} /> <span className="text-text-muted">Loading tasks...</span></div>
                    ) : (
                        <table className="min-w-full text-left">
                           <thead className="border-b border-white/10">
                                <tr>
                                    <th className="px-6 py-3 text-xs font-medium text-text-muted uppercase">Title</th>
                                    <th className="px-6 py-3 text-xs font-medium text-text-muted uppercase">Assigned To</th>
                                    <th className="px-6 py-3 text-xs font-medium text-text-muted uppercase">Due Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10">
                                {tasks.length > 0 ? tasks.map(task => (
                                    <tr key={task._id} className="hover:bg-background/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-base">{task.title}</td>
                                        {/* --- THIS IS THE FIX --- */}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">{getUserName(task.assignee_id)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">{new Date(task.due_date + 'Z').toLocaleDateString()}</td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan="3" className="text-center py-10 text-text-muted">No tasks found for this category.</td></tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- Main Page Component ---
const AnalyticsPage = () => {
    const [summary, setSummary] = useState(null);
    const [performanceData, setPerformanceData] = useState([]);
    const [userList, setUserList] = useState([]); // <-- FIX: Renamed 'staffList'
    const [loading, setLoading] = useState(true);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalTitle, setModalTitle] = useState('');
    const [modalTasks, setModalTasks] = useState([]);
    const [isModalLoading, setIsModalLoading] = useState(false);

    useEffect(() => {
        const fetchAllAnalytics = async () => {
            try {
                const [summaryRes, performanceRes, usersRes] = await Promise.all([
                    api.get('/analytics/summary'),
                    api.get('/analytics/staff-performance'),
                    api.get('/users/all') // <-- FIX: Fetch all users
                ]);
                setSummary(summaryRes.data);
                setPerformanceData(performanceRes.data);
                setUserList(usersRes.data); // <-- FIX: Save to userList
            } catch (err) {
                toast.error('Failed to load analytics data.');
            } finally {
                setLoading(false);
            }
        };
        fetchAllAnalytics();
    }, []);

    const handleCardClick = async (status, title) => {
        setIsModalOpen(true);
        setIsModalLoading(true);
        setModalTitle(title);
        setModalTasks([]);

        try {
            const url = status ? `/tasks/filter/?status=${status}` : '/tasks/filter/';
            const response = await api.get(url);
            setModalTasks(response.data);
        } catch (error) {
            toast.error(`Failed to load ${title}.`);
            setIsModalOpen(false);
        } finally {
            setIsModalLoading(false);
        }
    };

    // FIX: Use userList to find the name
    const getUserName = (userId) => userList.find(s => s._id === userId)?.full_name || 'Unknown';

    if (loading || !summary) {
        return <div className="min-h-screen bg-background flex justify-center items-center gap-3"><FaSpinner className="animate-spin text-primary" size={32} /> <span className="text-text-muted text-xl">Loading Analytics...</span></div>;
    }
    
    const chartData = Object.entries(summary.tasks_by_status).map(([name, value]) => ({ name, value }));

    return (
        <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
            <div className="max-w-7xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                        Admin Analytics
                    </h1>
                    <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                        <FaArrowLeft /> Back to Dashboard
                    </Link>
                </header>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <StatCard title="Total Tasks" value={summary.total_tasks} icon={<FaTasks />} onClick={() => handleCardClick(null, 'Total Tasks')} colorClass="text-primary" />
                    <StatCard title="Completed" value={summary.tasks_by_status.Completed} icon={<FaCheckDouble />} onClick={() => handleCardClick('Completed', 'Completed Tasks')} colorClass="text-accent" />
                    <StatCard title="Pending" value={summary.tasks_by_status.Pending} icon={<FaHourglassHalf />} onClick={() => handleCardClick('Pending', 'Pending Tasks')} colorClass="text-yellow-400" />
                </div>

                <div className="bg-surface/80 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-lg h-[450px] flex flex-col">
                    <h2 className="text-2xl font-bold text-text-base mb-4 flex-shrink-0">Task Status Breakdown</h2>
                    <div className="flex-grow w-full h-full"> 
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie 
                                    data={chartData} 
                                    cx="50%" 
                                    cy="50%" 
                                    labelLine={false} 
                                    innerRadius={80} 
                                    outerRadius={150} 
                                    fill="#8884d8" 
                                    dataKey="value" 
                                    paddingAngle={5} 
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                >
                                    {chartData.map((entry) => (<Cell key={`cell-${entry.name}`} fill={PIE_COLORS[entry.name]} className="focus:outline-none"/>))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.8)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '0.75rem', color: 'rgb(var(--color-text-base))' }}/>
                                <Legend wrapperStyle={{ color: 'rgb(var(--color-text-muted))' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                
                <StaffPerformanceTable performanceData={performanceData} />
            </div>

            <TaskListModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                title={modalTitle} 
                tasks={modalTasks} 
                isLoading={isModalLoading} 
                getUserName={getUserName} // FIX: Renamed getStaffName
            />
        </div>
    );
};

export default AnalyticsPage;

