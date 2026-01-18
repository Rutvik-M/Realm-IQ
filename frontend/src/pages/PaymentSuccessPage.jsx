import React from 'react';
import { Link } from  'react-router-dom';
import { FaCheckCircle, FaArrowLeft } from 'react-icons/fa';

const PaymentSuccessPage = () => {
  return (
    <div className="min-h-screen bg-background text-text-base p-4 sm:p-8 flex items-center justify-center">
      <div className="max-w-md w-full bg-surface/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-lg p-8 text-center">
        
        <FaCheckCircle className="mx-auto h-20 w-20 text-accent" />
        
        <h1 className="text-3xl font-bold text-text-base mt-6 mb-2">Payment Successful!</h1>
        <p className="text-text-muted mb-8">
          Thank you, your payment has been processed. Your records have been updated.
        </p>
        
        <Link 
          to="/dashboard" 
          className="flex items-center justify-center gap-2 bg-primary text-white font-bold py-3 px-6 rounded-lg shadow-md hover:bg-primary/90 transition-all duration-300"
        >
          <FaArrowLeft />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;