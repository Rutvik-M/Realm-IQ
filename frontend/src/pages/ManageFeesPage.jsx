import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaSpinner, FaUserGraduate } from 'react-icons/fa';

const ManageFeesPage = () => {
  const [feeData, setFeeData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeeData = async () => {
      try {
        const response = await api.get('/analytics/fee-status-by-student');
        setFeeData(response.data);
      } catch (err) {
        toast.error('Failed to load student fee data.');
      } finally {
        setLoading(false);
      }
    };
    fetchFeeData();
  }, []);

  if (loading) {
    return (
        <div className="min-h-screen bg-background flex justify-center items-center gap-3">
            <FaSpinner className="animate-spin text-primary" size={32} />
            <span className="text-text-muted text-xl">Loading Student Fee Report...</span>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                Student Fee Management
            </h1>
            <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                <FaArrowLeft /> Back to Dashboard
            </Link>
        </header>

        <div className="overflow-x-auto bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg">
          <table className="min-w-full">
            <thead className="border-b border-white/10">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Student Name</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Pending Fees (Count)</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Amount Pending</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-text-muted uppercase">Amount Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {feeData.length > 0 ? (
                feeData.map(student => (
                  <tr key={student.student_id} className="hover:bg-background/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                        <Link to={`/profile/${student.student_id}`} className="hover:text-accent transition-colors">
                            <div className="text-sm font-medium text-text-base">{student.full_name}</div>
                            <div className="text-xs text-text-muted">{student.email}</div>
                        </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">
                      {student.pending_fees_count > 0 ? (
                        <span className="font-bold text-yellow-400">{student.pending_fees_count}</span>
                      ) : (
                        <span className="text-accent">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {student.total_pending_amount > 0 ? (
                        <span className="font-bold text-primary">${student.total_pending_amount.toFixed(2)}</span>
                      ) : (
                        <span className="text-text-muted">$0.00</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-accent">${student.total_paid_amount.toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center py-10 text-text-muted">
                    <FaUserGraduate className="mx-auto h-12 w-12 text-text-muted/50" />
                    <p className="mt-4">No student data found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ManageFeesPage;