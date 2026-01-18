import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { FaArrowLeft, FaSpinner, FaDollarSign, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';

const MyFeesPage = () => {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [payingFeeId, setPayingFeeId] = useState(null);

  useEffect(() => {
    if (user?.role === 'student') {
      const fetchFees = async () => {
        try {
          const response = await api.get('/fees/my-fees');
          setFees(response.data);
        } catch (err) {
          toast.error('Failed to load fee information.');
        } finally {
          setLoading(false);
        }
      };
      fetchFees();
    } else {
      // Don't load fees for admins or staff on this page
      setLoading(false);
    }
  }, [user]);

  const handleMockPayment = async (feeId) => {
    setPayingFeeId(feeId); // Show spinner on this specific button
    try {
      // --- CHANGE 1: Added 'null' ---
      // This explicitly sends a POST request with no body.
      // It's safer and prevents some potential axios/FastAPI conflicts.
      await api.post(`/fees/${feeId}/mock-payment`, null);
      
      // On success, redirect to the success page
      navigate('/payment-success');

    } catch (err) {
      toast.error(err.response?.data?.detail || "Payment failed. Please try again.");
      setPayingFeeId(null); // Stop spinner on error
    }
  };

  if (loading) {
    return (
        <div className="min-h-screen bg-background flex justify-center items-center gap-3">
            <FaSpinner className="animate-spin text-primary" size={32} />
            <span className="text-text-muted text-xl">Loading Fee Information...</span>
        </div>
    );
  }
  
  const pendingFees = fees.filter(fee => fee.status === 'Pending');
  const paidFees = fees.filter(fee => fee.status === 'Paid');

  return (
    <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 selection:bg-accent/30">
      <div className="max-w-4xl mx-auto">
        <header className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-1">
                My Fees
            </h1>
            <Link to="/dashboard" className="flex items-center gap-2 bg-surface/80 text-text-muted font-semibold py-2 px-4 rounded-lg hover:text-text-base hover:bg-surface transition-colors">
                <FaArrowLeft /> Back to Dashboard
            </Link>
        </header>

        {/* --- Pending Fees Section --- */}
        <h2 className="text-2xl font-bold text-text-base mb-4">Pending Fees</h2>
        <div className="space-y-4">
          {pendingFees.length > 0 ? (
            pendingFees.map(fee => (
              <div key={fee.id} className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                  <div className="mb-4 sm:mb-0">
                    <h2 className="text-xl font-bold text-text-base">{fee.title}</h2>
                    <p className="text-text-muted mt-1 text-2xl font-bold text-primary">
                      ${fee.amount.toFixed(2)}
                    </p>
                    {fee.due_date && (
                        <p className="text-text-muted text-sm mt-1">
                            {/* --- CHANGE 2: Removed '+ 'Z'' ---
                                The fee.due_date from FastAPI is already a full
                                ISO string (e.g., "2025-10-25T14:00:00Z").
                                Adding another 'Z' was creating an invalid date.
                            */}
                            Due by: {format(new Date(fee.due_date), 'eeee, MMMM d, yyyy')}
                        </p>
                    )}
                  </div>
                  <button 
                    onClick={() => handleMockPayment(fee.id)}
                    disabled={payingFeeId === fee.id}
                    className="flex-shrink-0 w-full sm:w-auto flex items-center justify-center gap-2 bg-green-500 text-white font-bold py-3 px-6 rounded-lg shadow-md hover:bg-green-600 transition-all duration-300 disabled:bg-gray-500"
                  >
                    {payingFeeId === fee.id ? (
                      <FaSpinner className="animate-spin" />
                    ) : (
                      'Pay Now'
                    )}
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 text-center">
              <FaCheckCircle className="mx-auto h-12 w-12 text-accent/50" />
              <p className="mt-4 text-md text-text-muted">You have no pending fees. All caught up!</p>
            </div>
          )}
        </div>

        {/* --- Paid Fees Section --- */}
        <h2 className="text-2xl font-bold text-text-base mt-10 mb-4">Payment History</h2>
        <div className="space-y-4">
          {paidFees.length > 0 ? (
            paidFees.map(fee => (
              <div key={fee.id} className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-6 opacity-60">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                  <div>
                    <h2 className="text-xl font-bold text-text-base">{fee.title}</h2>
                    <p className="text-text-muted mt-1 text-2xl font-bold text-accent">
                      ${fee.amount.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-accent font-bold py-3 px-6">
                    <FaCheckCircle />
                    Paid
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 text-center opacity-60">
              <p className="text-text-muted">You have no payment history yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyFeesPage;