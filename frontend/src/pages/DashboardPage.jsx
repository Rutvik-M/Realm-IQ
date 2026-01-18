import React, { useState, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { api } from '../api/axios';
import TaskItem from '../components/TaskItem.jsx';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext.jsx';
import CreateFeeModal from '../components/CreateFeeModal';
import ScheduleMeetingModal from '../components/ScheduleMeetingModal';
import {
    FaDollarSign, FaPlus, FaSpinner, FaCheckCircle, FaCalendarAlt,
    FaUserCheck, FaVideo, FaSignOutAlt, FaChartLine, FaUsersCog, FaTasks,
    FaThList,
    FaUser, FaRegCalendarCheck, FaBriefcase
} from 'react-icons/fa'; // Added FaBriefcase

// --- Student View ---
const StudentDashboard = () => {
    // ... (This component is unchanged)
    const [tasks, setTasks] = useState([]);
    const [message, setMessage] = useState('Loading your assigned tasks...');
    const { refetchTrigger } = useNotifications();

    useEffect(() => {
        const fetchTasks = async () => {
            try {
                const response = await api.get('/tasks/assigned');
                setTasks(response.data);
                if (response.data.length === 0) {
                    setMessage('No tasks have been assigned to you yet.');
                }
            } catch (error) {
                setMessage('Could not retrieve assigned tasks.');
                toast.error('Failed to load tasks.');
            }
        };
        fetchTasks();
    }, [refetchTrigger]);

    const handleTaskUpdate = (updatedTask) => {
        setTasks(currentTasks =>
            currentTasks.map(task =>
                task._id === updatedTask._id ? updatedTask : task
            )
        );
    };

    return (
        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg transition-shadow duration-300 hover:shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-white/10">
                <h2 className="text-2xl font-bold text-text-base">
                    Your Assigned Tasks
                </h2>
                <span className="bg-primary/20 text-primary font-semibold text-sm px-3 py-1 rounded-full">
                    {tasks.length} Active
                </span>
            </div>
            
            <div className="p-6">
                {tasks.length === 0 ? (
                    <div className="text-center py-12">
                        <FaCheckCircle className="mx-auto h-16 w-16 text-accent/50" />
                        <h3 className="mt-4 text-xl font-semibold text-text-base">All Clear!</h3>
                        <p className="mt-2 text-md text-text-muted">{message}</p>
                    </div>
                ) : (
                    <ul className="space-y-4">
                        {tasks.map(task => (
                            <TaskItem
                                key={task._id}
                                task={task}
                                onTaskUpdate={handleTaskUpdate}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};


// --- Staff View (Teacher View) ---
// This is the new, redesigned component with tabs
const StaffDashboard = () => {
    const [activeTab, setActiveTab] = useState('myTasks'); // 'myTasks' or 'assignTask'
    
    // State for "My Tasks" tab
    const [assignedTasks, setAssignedTasks] = useState([]);
    const [message, setMessage] = useState('Loading your assigned tasks...');
    
    // State for "Assign Task" tab
    const [studentList, setStudentList] = useState([]);
    const [taskData, setTaskData] = useState({ title: '', description: '', due_date: '', assignee_id: '' });
    const [loading, setLoading] = useState(false);
    
    const { refetchTrigger } = useNotifications();

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch tasks assigned to this staff member
                const tasksRes = await api.get('/tasks/assigned');
                if (tasksRes.data.length === 0) {
                    setMessage('No tasks have been assigned to you yet.');
                } else {
                    setAssignedTasks(tasksRes.data);
                }

                // Fetch the list of students for the new form
                const studentsRes = await api.get('/users/students');
                setStudentList(studentsRes.data);

            } catch (error) {
                toast.error('Failed to load all dashboard data.');
            }
        };
        fetchData();
    }, [refetchTrigger]);

    const handleTaskUpdate = (updatedTask) => {
        setAssignedTasks(currentTasks =>
            currentTasks.map(task =>
                task._id === updatedTask._id ? updatedTask : task
            )
        );
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setTaskData({ ...taskData, [name]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const isoDueDate = new Date(taskData.due_date).toISOString();
            const taskToSubmit = {
                title: taskData.title,
                description: taskData.description,
                due_date: isoDueDate,
                assignee_id: taskData.assignee_id,
            };
            
            await api.post('/tasks/assign-to-student', taskToSubmit);
            toast.success('Task assigned to student successfully!');
            setTaskData({ title: '', description: '', due_date: '', assignee_id: '' });
        } catch (error) {
            const errorMsg = error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'An unexpected error occurred.';
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };
    
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const localDateTime = now.toISOString().slice(0, 16);

    const commonTabClass = "flex items-center gap-2 py-3 px-5 font-semibold transition-colors duration-300";
    const activeTabClass = "text-primary border-b-2 border-primary";
    const inactiveTabClass = "text-text-muted hover:text-text-base";

    return (
        <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
            {/* --- Tab Navigation --- */}
            <div className="flex border-b border-white/10 px-6">
                <button 
                    className={`${commonTabClass} ${activeTab === 'myTasks' ? activeTabClass : inactiveTabClass}`}
                    onClick={() => setActiveTab('myTasks')}
                >
                    <FaBriefcase />
                    My Admin Tasks
                </button>
                <button 
                    className={`${commonTabClass} ${activeTab === 'assignTask' ? activeTabClass : inactiveTabClass}`}
                    onClick={() => setActiveTab('assignTask')}
                >
                    <FaPlus />
                    Assign Task to Student
                </button>
            </div>

            {/* --- Tab Content --- */}
            <div className="p-6 sm:p-8">
                {/* My Tasks Tab Content */}
                <div className={`${activeTab === 'myTasks' ? 'block' : 'hidden'}`}>
                    {assignedTasks.length === 0 ? (
                        <div className="text-center py-12">
                            <FaCheckCircle className="mx-auto h-16 w-16 text-accent/50" />
                            <h3 className="mt-4 text-xl font-semibold text-text-base">All Clear!</h3>
                            <p className="mt-2 text-md text-text-muted">{message}</p>
                        </div>
                    ) : (
                        <ul className="space-y-4">
                            {assignedTasks.map(task => (
                                <TaskItem
                                    key={task._id}
                                    task={task}
                                    onTaskUpdate={handleTaskUpdate}
                                />
                            ))}
                        </ul>
                    )}
                </div>

                {/* Assign Task Tab Content */}
                <div className={`${activeTab === 'assignTask' ? 'block' : 'hidden'}`}>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="relative">
                            <FaTasks className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="text" id="title" name="title" value={taskData.title} onChange={handleChange} placeholder="Task Title" required className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" />
                        </div>
                        <div>
                            <textarea id="description" name="description" value={taskData.description} onChange={handleChange} placeholder="Task description..." required className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" rows="4"></textarea>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="relative">
                                <FaCalendarAlt className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                                <input type="datetime-local" id="due_date" name="due_date" value={taskData.due_date} onChange={handleChange} required className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" min={localDateTime} />
                            </div>
                            <div className="relative">
                                <FaUserCheck className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                                <select id="assignee_id" name="assignee_id" value={taskData.assignee_id} onChange={handleChange} required className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface rounded-lg focus:border-primary appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300">
                                    <option value="" disabled>-- Assign to a Student --</option>
                                    {studentList.map(student => (<option key={student._id} value={student._id}>{student.full_name}</option>))}
                                </select>
                            </div>
                        </div>
                        <button type="submit" disabled={loading} className="w-full flex justify-center items-center gap-2 bg-primary text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-primary/90 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]">
                            {loading ? <FaSpinner className="animate-spin h-5 w-5" /> : <FaPlus className="h-5 w-5" />}
                            {loading ? 'Assigning...' : 'Assign Task to Student'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

// --- Admin View ---
const AdminDashboard = () => {
    // ... (This component is unchanged)
    const [userList, setUserList] = useState([]);
    const [taskData, setTaskData] = useState({ title: '', description: '', due_date: '', assignee_id: '' });
    const [loading, setLoading] = useState(false);
    const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
    const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
    const isFormValid = taskData.title && taskData.description && taskData.due_date && taskData.assignee_id;

    useEffect(() => {
        api.get('/users/all')
            .then(response => setUserList(response.data))
            .catch(error => toast.error("Could not load user list."));
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setTaskData({ ...taskData, [name]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid) {
            toast.warn("Please fill out all fields.");
            return;
        }
        setLoading(true);
        try {
            const isoDueDate = new Date(taskData.due_date).toISOString();
            await api.post('/tasks/', { ...taskData, due_date: isoDueDate, assignee_id: taskData.assignee_id });
            toast.success('Task created successfully!');
            setTaskData({ title: '', description: '', due_date: '', assignee_id: '' });
        } catch (error) {
            const errorMsg = error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'An unexpected error occurred.';
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };
    
    const localDateTime = new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-text-base">Create & Assign Task</h2>
                <p className="text-md text-text-muted mt-1 mb-6">Delegate a new task to any team member.</p>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="relative">
                        <FaThList className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                        <input type="text" id="title" name="title" value={taskData.title} onChange={handleChange} placeholder="Task Title (e.g., Finalize Q4 Report)" required className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface focus:border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" />
                    </div>
                    <div>
                        <textarea id="description" name="description" value={taskData.description} onChange={handleChange} placeholder="Provide a detailed description of the task..." required className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" rows="4"></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="relative">
                            <FaCalendarAlt className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <input type="datetime-local" id="due_date" name="due_date" value={taskData.due_date} onChange={handleChange} required className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300" min={localDateTime} />
                        </div>
                        <div className="relative">
                            <FaUserCheck className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
                            <select id="assignee_id" name="assignee_id" value={taskData.assignee_id} onChange={handleChange} required className="w-full pl-12 pr-4 py-3 bg-background border-2 border-surface rounded-lg focus:border-primary appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-300">
                                <option value="" disabled>-- Assign to a User --</option>
                                {userList.map(user => (<option key={user._id} value={user._id}>{user.full_name} ({user.role})</option>))}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={!isFormValid || loading} className="w-full flex justify-center items-center gap-2 bg-primary text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-primary/90 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]">
                        {loading ? <FaSpinner className="animate-spin h-5 w-5" /> : <FaPlus className="h-5 w-5" />}
                        {loading ? 'Assigning Task...' : 'Create & Assign Task'}
                    </button>
                </form>
            </div>
            
            <div className="lg:col-span-1">
                <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 sticky top-24">
                    <h3 className="text-xl font-bold text-text-base border-b border-white/10 pb-4">Admin Toolkit</h3>
                    <p className="text-sm text-text-muted my-4">Quick actions for team management.</p>
                    <div className="space-y-4">
                        <button onClick={() => setIsMeetingModalOpen(true)} className="w-full flex items-center justify-center gap-2 bg-accent text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-accent/90 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]">
                            <FaVideo />
                            Schedule Meeting
                        </button>
                        <button onClick={() => setIsFeeModalOpen(true)} className="w-full flex items-center justify-center gap-2 bg-blue-500 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-blue-600 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]">
                            <FaDollarSign />
                            Create Fee Request
                        </button>
                    </div>
                </div>
            </div>
            
            <ScheduleMeetingModal isOpen={isMeetingModalOpen} onClose={() => setIsMeetingModalOpen(false)} staffList={userList} />
            <CreateFeeModal isOpen={isFeeModalOpen} onClose={() => setIsFeeModalOpen(false)} />
        </div>
    );
};

// --- Main Dashboard Page ---
const DashboardPage = () => {
    const { user, logout } = useAuth();

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <FaSpinner className="animate-spin h-8 w-8 text-primary" />
                <p className="ml-3 text-text-muted">Loading user session...</p>
            </div>
        );
    }

    const navLinks = [
      { to: "/analytics", label: "Analytics", icon: FaChartLine },
      { to: "/manage-staff", label: "Manage Staff", icon: FaUsersCog },
      { to: "/manage-tasks", label: "Manage Tasks", icon: FaTasks },
      { to: "/manage-fees", label: "Manage Fees", icon: FaDollarSign }
    ];
    
    const staffNavLinks = [
        { to: "/manage-student-tasks", label: "Manage Student Tasks", icon: FaTasks }
    ];

    let actionButtons = [
        { to: "/my-meetings", label: "My Meetings", icon: FaRegCalendarCheck },
        { to: "/profile", label: "My Profile", icon: FaUser },
    ];

    if (user.role === 'student') {
        actionButtons.unshift({ to: "/my-fees", label: "My Fees", icon: FaDollarSign });
    }
    
    const renderDashboard = () => {
        switch (user.role) {
            case 'admin':
                return <AdminDashboard />;
            case 'staff':
                return <StaffDashboard />;
            case 'student':
                return <StudentDashboard />;
            default:
                return <div>Unknown user role.</div>;
        }
    };

    return (
        <div className="min-h-screen bg-background text-text-base selection:bg-accent/30">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                    <div>
                        <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                            Dashboard
                        </h1>
                        <p className="text-md text-text-muted mt-1">
                            Welcome, <strong className="font-semibold text-text-base">{user.full_name}</strong>
                        </p>
                    </div>
                    <div className="flex items-center gap-x-2 sm:gap-x-3 w-full sm:w-auto">
                        <div className="hidden md:flex items-center gap-x-1 bg-surface/80 p-1 rounded-full border border-white/10">
                            {user.role === 'admin' && navLinks.map(link => (
                                <Link key={link.to} to={link.to} className="px-4 py-2 rounded-full text-sm font-medium text-text-muted hover:bg-background hover:text-text-base transition-colors">
                                    {link.label}
                                </Link>
                            ))}
                            {user.role === 'staff' && staffNavLinks.map(link => (
                                <Link key={link.to} to={link.to} className="px-4 py-2 rounded-full text-sm font-medium text-text-muted hover:bg-background hover:text-text-base transition-colors">
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                        <div className="flex-grow sm:flex-grow-0">{user.role === 'admin' && <SearchBar />}</div>
                        <div className="flex items-center gap-x-1 bg-surface/80 p-1 rounded-full border border-white/10">
                            <NotificationBell />
                            {actionButtons.map(btn => (
                                <ActionButton key={btn.to} to={btn.to} label={btn.label}>
                                    <btn.icon className="h-5 w-5 text-text-muted" />
                                </ActionButton>
                            ))}
                            <ActionButton onClick={logout} label="Log Out" isButton>
                                <FaSignOutAlt className="h-5 w-5 text-red-400" />
                            </ActionButton>
                        </div>
                    </div>
                </header>
                
                <main>
                    {renderDashboard()}
                </main>
            </div>
        </div>
    );
};

const ActionButton = ({ to, label, children, onClick, isButton }) => {
    const commonClasses = "relative group block p-2.5 rounded-full hover:bg-background transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";
    const content = (
        <>
            {children}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-text-base text-background text-xs font-semibold rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {label}
            </div>
        </>
    );

    if (isButton) {
        return <button onClick={onClick} aria-label={label} className={commonClasses}>{content}</button>;
    }
    return <Link to={to} aria-label={label} className={commonClasses}>{content}</Link>;
};

export default DashboardPage;

