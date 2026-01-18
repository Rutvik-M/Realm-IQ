import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { FaSpinner, FaTimes } from 'react-icons/fa';

const CreateFeeModal = ({ isOpen, onClose }) => {
    const [studentList, setStudentList] = useState([]);
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [selectedStudents, setSelectedStudents] = useState([]);
    const [loading, setLoading] = useState(false);

    // Fetch the list of all students when the modal opens
    useEffect(() => {
        if (isOpen) {
            api.get('/users/students')
                .then(response => {
                    setStudentList(response.data);
                })
                .catch(() => {
                    toast.error("Failed to load student list.");
                });
        }
    }, [isOpen]);

    const handleSelectChange = (e) => {
        const options = Array.from(e.target.selectedOptions, option => option.value);
        setSelectedStudents(options);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/fees/', {
                title,
                amount: parseFloat(amount),
                due_date: dueDate ? new Date(dueDate).toISOString() : null,
                student_ids: selectedStudents
            });
            toast.success("Fee request created and notifications sent!");
            onClose(); // Close the modal
            // Reset form
            setTitle('');
            setAmount('');
            setDueDate('');
            setSelectedStudents([]);
        } catch (err) {
            toast.error(err.response?.data?.detail || "Failed to create fee request.");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
            <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-lg animate-scaleIn flex flex-col">
                <div className="flex justify-between items-center p-6 border-b border-white/10">
                    <h2 className="text-2xl font-bold text-text-base">Create New Fee Request</h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-background"><FaTimes className="text-text-muted"/></button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
                    <div>
                        <label className="block text-sm font-medium mb-2 text-text-muted">Fee Title (e.g., Exam Fee)</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none" required />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2 text-text-muted">Amount ($)</label>
                            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-2 text-text-muted">Due Date (Optional)</label>
                            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none" />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium mb-2 text-text-muted">Assign to Students (Hold Ctrl/Cmd to select multiple)</label>
                        <select
                            multiple
                            value={selectedStudents}
                            onChange={handleSelectChange}
                            className="w-full h-40 p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none"
                            required
                        >
                            {studentList.length > 0 ? (
                                studentList.map(student => (
                                    <option key={student._id} value={student._id}>{student.full_name} ({student.email})</option>
                                ))
                            ) : (
                                <option disabled>Loading students...</option>
                            )}
                        </select>
                    </div>

                    <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-white/10">
                        <button type="button" onClick={onClose} className="bg-surface hover:bg-surface/80 text-text-base font-bold py-2 px-6 rounded-lg">Cancel</button>
                        <button type="submit" disabled={loading} className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary/90 disabled:opacity-50">
                            {loading ? <FaSpinner className="animate-spin" /> : "Create Fee"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateFeeModal;