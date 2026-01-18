import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { FaArrowLeft, FaSpinner, FaTimes, FaEdit, FaTrash } from 'react-icons/fa'; // Added icons

const ManageStaffPage = () => {
  const { user } = useAuth();
  const [userList, setUserList] = useState([]); // Renamed from staffList
  const [loading, setLoading] = useState(true);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/users/all');
        setUserList(response.data);
      } catch (err) {
        toast.error('Failed to load user data.');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleDelete = async (userId, userName) => {
    if (user._id === userId) {
      toast.error("You cannot delete your own account.");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${userName}? This action cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/users/${userId}`);
      toast.success(`${userName} has been deleted successfully.`);
      setUserList(currentUserList => currentUserList.filter(u => u._id !== userId));
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete user.');
    }
  };
  
  const openEditModal = (userToEdit) => {
    setEditingUser(userToEdit);
    setIsEditModalOpen(true);
  };

  const handleEditFormChange = (e) => {
    setEditingUser({
      ...editingUser,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const response = await api.put(`/users/${editingUser._id}`, {
        full_name: editingUser.full_name,
        email: editingUser.email,
        role: editingUser.role,
      });

      setUserList(currentList => 
        currentList.map(u => (u._id === editingUser._id ? response.data : u))
      );
      
      toast.success("User updated successfully.");
      setIsEditModalOpen(false);
      setEditingUser(null);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to update user.");
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex justify-center items-center gap-3"><FaSpinner className="animate-spin text-primary" size={32} /> <span className="text-text-muted text-xl">Loading Users...</span></div>;
  }
  
  const roleStyles = {
    admin: "bg-accent/20 text-accent",
    staff: "bg-primary/20 text-primary",
    student: "bg-gray-500/20 text-gray-300"
  };

  return (
    <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                Manage Users
            </h1>
            <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                <FaArrowLeft /> Back to Dashboard
            </Link>
        </header>

        <div className="overflow-x-auto bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
          <table className="min-w-full">
            <thead className="border-b border-white/10">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Name</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Email</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Role</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-text-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {userList.map((u) => (
                <tr key={u._id} className="hover:bg-background/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-base">{u.full_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">{u.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${roleStyles[u.role] || 'bg-gray-500/20 text-gray-300'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onClick={() => openEditModal(u)} className="font-semibold text-purple-400 hover:text-purple-300 mr-4">Edit</button>
                    <button onClick={() => handleDelete(u._id, u.full_name)} className="font-semibold text-red-400 hover:text-red-300">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- Edit User Modal with Dark Mode Styles --- */}
      {isEditModalOpen && editingUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
            <div className="bg-surface/90 border border-white/10 rounded-2xl shadow-xl w-full max-w-lg animate-scaleIn">
                <div className="flex justify-between items-center p-6 border-b border-white/10">
                    <h2 className="text-2xl font-bold text-text-base">Edit User: {editingUser.full_name}</h2>
                    <button onClick={() => setIsEditModalOpen(false)} className="p-2 rounded-full hover:bg-background"><FaTimes className="text-text-muted"/></button>
                </div>
                <form onSubmit={handleUpdateUser} className="p-6 space-y-6">
                  <div>
                    <label htmlFor="full_name" className="block text-sm font-medium mb-2 text-text-muted">Full Name</label>
                    <input type="text" name="full_name" id="full_name" value={editingUser.full_name} onChange={handleEditFormChange} className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none" required />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-2 text-text-muted">Email</label>
                    <input type="email" name="email" id="email" value={editingUser.email} onChange={handleEditFormChange} className="w-full p-3 bg-background border-2 border-surface rounded-lg focus:border-primary focus:outline-none" required />
                  </div>
                  <div>
                    <label htmlFor="role" className="block text-sm font-medium mb-2 text-text-muted">Role</label>
                    {/* --- THIS IS THE FIX --- */}
                    <select name="role" id="role" value={editingUser.role} onChange={handleEditFormChange} className="w-full p-3 bg-background border-2 border-surface rounded-lg appearance-none focus:border-primary focus:outline-none">
                      <option value="student">student</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-4 pt-4 mt-4 border-t border-white/10">
                    <button type="button" onClick={() => setIsEditModalOpen(false)} className="bg-surface hover:bg-surface/80 text-text-base font-bold py-2 px-6 rounded-lg">Cancel</button>
                    <button type="submit" className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-primary/90">Update User</button>
                  </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default ManageStaffPage;