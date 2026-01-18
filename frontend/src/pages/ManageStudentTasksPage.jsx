import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useNotifications } from '../context/NotificationContext';
import { formatRelative, format } from 'date-fns';
import { FaArrowLeft, FaSpinner, FaTimes, FaUserCircle, FaPaperPlane, FaFileUpload, FaDownload, FaTrash, FaRegCalendarCheck, FaComments, FaEdit, FaCheck } from 'react-icons/fa';

const ManageStudentTasksPage = () => {
    const [tasks, setTasks] = useState([]);
    const [userList, setUserList] = useState([]);
    const [loading, setLoading] = useState(true);
    const { refetchTrigger, latestUpdatedTask } = useNotifications();
    const [flashingTaskId, setFlashingTaskId] = useState(null);

    // State for modals
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [reviewingTask, setReviewingTask] = useState(null);
    const [reviewComment, setReviewComment] = useState('');
    const [reviewStatus, setReviewStatus] = useState('Pending');
    const [isCommentsModalOpen, setIsCommentsModalOpen] = useState(false);
    const [viewingTask, setViewingTask] = useState(null);
    const [newComment, setNewComment] = useState('');
    const [isFilesModalOpen, setIsFilesModalOpen] = useState(false);
    const [viewingTaskFiles, setViewingTaskFiles] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [tasksRes, usersRes] = await Promise.all([
                    api.get('/tasks/created-by-me'),
                    api.get('/users/students')
                ]);
                setTasks(tasksRes.data);
                setUserList(usersRes.data);
            } catch (err) {
                toast.error('Failed to load data.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [refetchTrigger]);

    useEffect(() => {
        if (latestUpdatedTask) {
            setTasks(currentTasks =>
                currentTasks.map(task =>
                    task._id === latestUpdatedTask._id ? latestUpdatedTask : task
                )
            );
            if (tasks.find(t => t._id === latestUpdatedTask._id)) {
                setFlashingTaskId(latestUpdatedTask._id);
                const timer = setTimeout(() => {
                    setFlashingTaskId(null);
                }, 2000);
                return () => clearTimeout(timer);
            }
        }
    }, [latestUpdatedTask, tasks]);

    // --- Modal Handler Functions ---

    const openReviewModal = (task) => {
        setReviewingTask(task);
        setReviewComment(task.admin_comment || '');
        setReviewStatus(task.status);
        setIsReviewModalOpen(true);
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!reviewingTask) return;
        try {
            const response = await api.patch(`/tasks/${reviewingTask._id}/review`, {
                status: reviewStatus,
                comment: reviewComment,
            });
            setTasks(currentTasks => currentTasks.map(t => (t._id === reviewingTask._id ? response.data : t)));
            toast.success('Task review submitted successfully.');
            setIsReviewModalOpen(false);
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to submit review.');
        }
    };

    const openCommentsModal = (task) => {
        setViewingTask(task);
        setIsCommentsModalOpen(true);
    };

    const handlePostComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim() || !viewingTask) return;
        try {
            const response = await api.post(`/tasks/${viewingTask._id}/comments`, { text: newComment });
            setTasks(currentTasks => currentTasks.map(t => (t._id === viewingTask._id ? response.data : t)));
            setViewingTask(response.data);
            setNewComment('');
        } catch (error) {
            toast.error("Failed to post comment.");
        }
    };
    
    const openFilesModal = (task) => {
        setViewingTaskFiles(task);
        setIsFilesModalOpen(true);
    };

    const getUserName = (userId) => {
        const user = userList.find(u => u._id === userId);
        return user ? user.full_name : 'Unknown Student';
    };

    const statusStyles = {
        'Pending': "bg-yellow-400/20 text-yellow-400",
        'In Progress': "bg-primary/20 text-primary",
        'Completed': "bg-accent/20 text-accent",
    };
    
    if (loading) {
        return <div className="min-h-screen bg-background flex justify-center items-center gap-3"><FaSpinner className="animate-spin text-primary" size={32} /> <span className="text-text-muted text-xl">Loading Student Tasks...</span></div>;
    }

    return (
        <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
            <div className="max-w-7xl mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                        Manage Student Tasks
                    </h1>
                    <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                        <FaArrowLeft /> Back to Dashboard
                    </Link>
                </header>

                <div className="overflow-x-auto bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
                    <table className="min-w-full">
                        <thead className="border-b border-white/10">
                            <tr>
                                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Task Title</th>
                                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Assigned To (Student)</th>
                                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Status</th>
                                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Due Date</th>
                                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Files</th>
                                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Comments</th>
                                <th className="px-6 py-4 text-right text-sm font-semibold text-text-muted uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                            {tasks.length > 0 ? tasks.map(task => (
                                <tr key={task._id} className={`transition-colors duration-300 ${task._id === flashingTaskId ? 'bg-accent/20' : 'hover:bg-background/50'}`}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-base">{task.title}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">
                                        <Link to={`/profile/${task.assignee_id}`} className="hover:text-accent transition-colors">
                                            {getUserName(task.assignee_id)}
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${statusStyles[task.status] || 'bg-gray-500/20 text-gray-300'}`}>{task.status}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">{format(new Date(task.due_date + 'Z'), 'P p')}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <button onClick={() => openFilesModal(task)} className="font-semibold text-accent hover:underline">
                                            View ({task.files ? task.files.length : 0})
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <button onClick={() => openCommentsModal(task)} className="font-semibold text-accent hover:underline">
                                            View ({task.comments ? task.comments.length : 0})
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={() => openReviewModal(task)} className="font-semibold text-green-400 hover:text-green-300 mr-4">Review</button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="7" className="text-center py-10 text-text-muted">You have not assigned any tasks to students yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* --- All 3 Modals (Files, Comments, Review) --- */}
            
            {isFilesModalOpen && viewingTaskFiles && (
                 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
                    <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-2xl animate-scaleIn flex flex-col">
                        <div className="flex justify-between items-center p-6 border-b border-white/10">
                            <h2 className="text-2xl font-bold text-text-base truncate pr-4">Files for: {viewingTaskFiles.title}</h2>
                            <button onClick={() => setIsFilesModalOpen(false)} className="p-2 rounded-full hover:bg-background"><FaTimes className="text-text-muted"/></button>
                        </div>
                        <div className="p-6 overflow-y-auto max-h-[60vh] flex-grow">
                            <ul className="space-y-3">
                                {viewingTaskFiles.files && viewingTaskFiles.files.length > 0 ? (
                                    viewingTaskFiles.files.map(file => (
                                        <li key={file.id} className="bg-background rounded-lg p-3 flex justify-between items-center text-sm">
                                            <a href={file.file_path} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-accent hover:underline">
                                                <FaDownload />
                                                <span className="truncate">{file.original_filename}</span>
                                            </a>
                                            {/* Staff do not have permission to delete files */}
                                        </li>
                                    ))
                                ) : (<p className="text-center py-8 text-text-muted">No files attached to this task.</p>)}
                            </ul>
                        </div>
                        <div className="p-6 flex justify-end border-t border-white/10">
                            <button onClick={() => setIsFilesModalOpen(false)} className="bg-surface hover:bg-surface/80 text-text-base font-bold py-2 px-6 rounded-lg">Close</button>
                        </div>
                    </div>
                </div>
            )}
            
            {isCommentsModalOpen && viewingTask && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
                    <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-2xl animate-scaleIn flex flex-col">
                        <div className="flex justify-between items-center p-6 border-b border-white/10">
                            <h2 className="text-2xl font-bold text-text-base truncate pr-4">Discussion: {viewingTask.title}</h2>
                            {/* Staff do not have permission to clear comments */}
                            <button onClick={() => setIsCommentsModalOpen(false)} className="p-2 rounded-full hover:bg-background ml-auto"><FaTimes className="text-text-muted"/></button>
                        </div>
                        <div className="p-6 overflow-y-auto max-h-[50vh] flex-grow">
                             <div className="space-y-4">
                                {viewingTask.comments && viewingTask.comments.length > 0 ? (
                                    viewingTask.comments.map((comment) => (
                                        <div key={comment.timestamp} className="flex items-start gap-3">
                                            <FaUserCircle className="text-3xl text-text-muted flex-shrink-0 mt-1" />
                                            <div className="bg-background rounded-lg p-3 w-full">
                                                <div className="flex items-baseline gap-2">
                                                    <p className="font-bold text-text-base">{comment.user_name}</p>
                                                    <span className="text-xs text-text-muted">{formatRelative(new Date(comment.timestamp + 'Z'), new Date())}</span>
                                                </div>
                                                <p className="text-text-muted break-words text-sm">{comment.text}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (<p className="text-center py-8 text-text-muted">No comments yet. Start the discussion!</p>)}
                            </div>
                        </div>
                        <form onSubmit={handlePostComment} className="p-6 border-t border-white/10 flex gap-4 items-center flex-shrink-0">
                            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write a comment..." className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50" />
                            <button type="submit" disabled={!newComment.trim()} className="p-3 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"><FaPaperPlane size={20} /></button>
                        </form>
                    </div>
                </div>
            )}
            
            {isReviewModalOpen && reviewingTask && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
                    <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-lg animate-scaleIn">
                        <div className="flex justify-between items-center p-6 border-b border-white/10">
                            <h2 className="text-2xl font-bold text-text-base truncate pr-4">Review Task: {reviewingTask.title}</h2>
                            <button onClick={() => setIsReviewModalOpen(false)} className="p-2 rounded-full hover:bg-background"><FaTimes className="text-text-muted"/></button>
                        </div>
                        <form onSubmit={handleReviewSubmit} className="p-6 space-y-6">
                            <div>
                                <label className="block text-sm font-medium mb-2 text-text-muted">Set Status</label>
                                <select value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)} className="w-full p-3 bg-background border-2 border-surface rounded-lg appearance-none focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50">
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2 text-text-muted">Comments for Student</label>
                                <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} rows="4" className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"></textarea>
                            </div>
                            <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-white/10">
                                <button type="button" onClick={() => setIsReviewModalOpen(false)} className="bg-surface hover:bg-surface/80 text-text-base font-bold py-2 px-6 rounded-lg">Cancel</button>
                                <button type="submit" className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary/90">Submit Review</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
export default ManageStudentTasksPage;