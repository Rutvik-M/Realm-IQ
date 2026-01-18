import React, { useState, useRef } from 'react';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { format, formatRelative } from 'date-fns';
import { Link } from 'react-router-dom';
import { 
    FaSpinner, FaPaperclip, FaComments, FaPaperPlane, FaFileUpload, FaDownload, 
    FaUserCircle, FaInfoCircle, FaClock, FaTrash
} from 'react-icons/fa';

const TaskItem = ({ task, onTaskUpdate }) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState(null);
    const [newComment, setNewComment] = useState('');
    const [isExpanded, setIsExpanded] = useState(false);
    const fileInputRef = useRef(null);

    const handleFileSelect = (e) => setSelectedFiles(e.target.files);

    const handleFileUpload = async () => {
        if (!selectedFiles || selectedFiles.length === 0) return;
        setLoading(true);
        const formData = new FormData();
        for (let i = 0; i < selectedFiles.length; i++) {
            formData.append("files", selectedFiles[i]);
        }
        try {
            const response = await api.post(`/tasks/${task._id}/files`, formData);
            onTaskUpdate(response.data);
            toast.success("File(s) uploaded successfully!");
            setSelectedFiles(null);
            if(fileInputRef.current) fileInputRef.current.value = "";
        } catch (error) {
            toast.error(error.response?.data?.detail || "Failed to upload file(s).");
        } finally {
            setLoading(false);
        }
    };

    const handlePostComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        setLoading(true);
        try {
            const response = await api.post(`/tasks/${task._id}/comments`, { text: newComment });
            onTaskUpdate(response.data);
            setNewComment('');
        } catch (error) {
            toast.error("Failed to post comment.");
        } finally {
            setLoading(false);
        }
    };

    const statusStyles = {
        'Pending': "bg-yellow-400/20 text-yellow-400",
        'In Progress': "bg-primary/20 text-primary",
        'Completed': "bg-accent/20 text-accent",
        'Needs Review': "bg-orange-400/20 text-orange-400",
    };

    return (
        <li 
            className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 transition-all duration-300 ease-in-out"
            onMouseEnter={() => setIsExpanded(true)}
            onMouseLeave={() => setIsExpanded(false)}
        >
            {/* --- Main Task Info (Always Visible) --- */}
            <div className="flex justify-between items-start gap-4">
                <div>
                    {/* --- THIS IS THE FIX --- */}
                    {/* Changed 'task.admin_id' to 'task.creator_id' */}
                    <Link to={`/profile/${task.creator_id}`} className="group">
                        <h3 className="font-bold text-lg text-text-base group-hover:text-accent transition-colors">{task.title}</h3>
                        <p className="text-xs text-text-muted group-hover:underline">View Assignor Profile</p>
                    </Link>
                    <p className="text-text-muted mt-2 text-sm">{task.description}</p>
                    <div className="flex items-center gap-2 text-xs text-text-muted mt-2">
                        <FaClock />
                        <span>Due by: {format(new Date(task.due_date + 'Z'), 'P p')}</span>
                    </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize whitespace-nowrap ${statusStyles[task.status] || 'bg-gray-500/20 text-gray-300'}`}>
                    {task.status}
                </span>
            </div>
            
            {task.admin_comment && (
                <div className="bg-yellow-500/10 border-l-4 border-yellow-500 p-3 rounded mt-4">
                    <h4 className="text-sm font-bold text-yellow-400 flex items-center gap-2"><FaInfoCircle/> Admin Feedback:</h4>
                    <p className="text-sm text-yellow-300 mt-1 pl-1">{task.admin_comment}</p>
                </div>
            )}

            {/* --- Dynamic Expanded Section --- */}
            <div className={`transition-[max-height,padding] duration-500 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[1000px] pt-4 mt-4 border-t border-white/10' : 'max-h-0'}`}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Files Section */}
                    <div className="flex flex-col gap-3">
                        <h4 className="text-sm font-semibold text-text-base flex items-center gap-2"><FaPaperclip /> Attached Files</h4>
                        <div className="space-y-2">
                            {task.files?.length > 0 ? (
                                task.files.map((file, index) => (
                                    <div key={file.id} style={{transitionDelay: `${index * 100}ms`}} className={`bg-background rounded-lg p-2 text-sm transition-all duration-300 ${isExpanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'}`}>
                                        <a href={file.file_path} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-accent hover:underline"><FaDownload /><span>{file.original_filename}</span></a>
                                    </div>
                                ))
                            ) : (<p className="text-xs text-text-muted">No files submitted.</p>)}
                        </div>
                        <div className="flex items-center gap-2 mt-auto">
                            <input ref={fileInputRef} type="file" multiple onChange={handleFileSelect} id={`file-upload-${task._id}`} className="hidden" />
                            <label htmlFor={`file-upload-${task._id}`} className="flex-grow cursor-pointer text-sm text-text-muted file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/20 file:text-primary hover:file:bg-primary/30">
                                {selectedFiles ? `${selectedFiles.length} file(s) chosen` : 'Choose files...'}
                            </label>
                            {selectedFiles && <button onClick={handleFileUpload} disabled={loading} className="p-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-60">{loading ? <FaSpinner className="animate-spin" /> : <FaFileUpload />}</button>}
                        </div>
                    </div>
                    {/* Discussion Section */}
                    <div className="flex flex-col gap-3">
                        <h4 className="text-sm font-semibold text-text-base flex items-center gap-2"><FaComments /> Discussion</h4>
                        <div className="space-y-3 max-h-48 overflow-y-auto pr-2 flex-grow">
                             {task.comments?.length > 0 ? (
                                task.comments.map((comment, index) => (
                                    <div key={comment.timestamp} style={{transitionDelay: `${index * 100}ms`}} className={`flex items-start gap-3 transition-all duration-300 ${isExpanded ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`}>
                                        <FaUserCircle className="text-3xl text-text-muted flex-shrink-0 mt-1" />
                                        <div className="bg-background rounded-lg p-3 w-full"><div className="flex items-baseline gap-2"><p className="font-bold text-text-base">{comment.user_name}</p><span className="text-xs text-text-muted">{formatRelative(new Date(comment.timestamp + 'Z'), new Date())}</span></div><p className="text-text-muted break-words text-sm">{comment.text}</p></div>
                                    </div>
                                ))
                            ) : (<p className="text-xs text-center py-4 text-text-muted">No comments yet.</p>)}
                        </div>
                        <form onSubmit={handlePostComment} className="flex gap-2 items-center mt-auto">
                            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write a comment..." className="w-full p-2 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm" disabled={loading} />
                            <button type="submit" disabled={loading || !newComment.trim()} className="p-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-60"><FaPaperPlane /></button>
                        </form>
                    </div>
                </div>
            </div>
        </li>
    );
};

export default TaskItem;