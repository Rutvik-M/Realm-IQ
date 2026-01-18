// Filename: src/pages/HomePage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { FaRocket, FaTwitter, FaGithub, FaLinkedin } from 'react-icons/fa';

// Sub-component for the video cards
const FeatureVideoCard = ({ videoSrc, title, description, delay }) => (
    <div 
        className="bg-surface/50 backdrop-blur-lg border border-white/10 rounded-2xl p-6 text-center transform transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-accent/30 animate-fade-in-up"
        style={{ animationDelay: delay }}
    >
        <div className="aspect-video bg-background rounded-lg mb-4 overflow-hidden">
            <video
                src={videoSrc}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
            />
        </div>
        <h3 className="text-xl font-bold text-text-base">{title}</h3>
        <p className="text-sm text-text-muted mt-2">{description}</p>
    </div>
);


const HomePage = () => {
  return (
    <div className="min-h-screen bg-background text-text-base selection:bg-accent/30">
      
      <div className="relative isolate overflow-hidden">
        {/* Aurora Background Effect */}
        <div className="absolute inset-0 -z-10 w-full h-full animate-aurora bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent/20 via-primary/10 to-transparent"></div>

        {/* --- Hero Section --- */}
        <section className="relative min-h-screen flex flex-col items-center justify-center text-center p-4">
            {/* Top-left Logo */}
            <div className="absolute top-6 left-6 z-10">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="bg-gradient-to-r from-primary to-accent p-2 rounded-lg transition-transform duration-300 group-hover:scale-110">
                        <FaRocket className="text-white h-5 w-5" />
                    </div>
                    <span className="text-xl font-bold text-text-base">Realm IQ</span>
                </Link>
            </div>
            {/* Top-right Controls */}
            <div className="absolute top-6 right-6 z-10 flex items-center gap-4">
                <ThemeToggle />
                <Link to="/auth" className="bg-primary/80 text-white font-bold py-2 px-5 rounded-lg text-sm hover:bg-primary transition-all transform hover:scale-105">
                    Get Started
                </Link>
            </div>

            {/* Hero Content */}
            <div className="relative z-10 flex flex-col items-center">
                <h1 className="text-5xl md:text-7xl font-extrabold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent pb-3 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                Orchestrate Your Success
                </h1>
                <p className="max-w-3xl text-lg md:text-xl text-text-muted mb-10 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
                The all-in-one platform for managing your team's tasks, projects, and performance with real-time insights and collaboration.
                </p>
                <Link 
                to="/auth" 
                className="flex items-center gap-3 bg-primary text-white font-bold py-4 px-10 rounded-full text-lg transition-all duration-300 transform hover:-translate-y-1 hover:shadow-2xl hover:shadow-accent/50 focus:outline-none focus:ring-4 focus:ring-accent/50 animate-fade-in-up"
                style={{ animationDelay: '600ms' }}
                >
                Launch Your Realm <FaRocket />
                </Link>
            </div>
        </section>

        {/* --- Features / Video Section --- */}
        <section className="py-20 px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    <h2 className="text-4xl md:text-5xl font-bold text-text-base">Discover What's Possible</h2>
                    <p className="text-lg text-text-muted mt-3">Realm IQ transforms your workflow from chaos to clarity.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <FeatureVideoCard 
                        title="Dynamic Task Management"
                        description="Assign, track, and manage tasks in a fluid, real-time environment."
                        delay="0ms"
                        videoSrc="https://cdn.pixabay.com/video/2021/01/27/63040-505518614_tiny.mp4"
                    />
                    <FeatureVideoCard 
                        title="Real-Time Collaboration"
                        description="Communicate with your team, share files, and schedule meetings seamlessly."
                        delay="200ms"
                        videoSrc="https://cdn.pixabay.com/video/2024/02/27/202134-917314709_tiny.mp4"
                    />
                    <FeatureVideoCard 
                        title="Performance Analytics"
                        description="Gain valuable insights into team performance with our powerful analytics dashboard."
                        delay="400ms"
                        videoSrc="https://cdn.pixabay.com/video/2020/01/30/31772-388253161_large.mp4"
                    />
                </div>
            </div>
        </section>
        
        {/* --- Footer Section --- */}
        <footer className="relative z-10 border-t border-white/10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto py-16 text-center">
                <Link to="/" className="inline-flex items-center gap-2 group mb-4">
                    <div className="bg-gradient-to-r from-primary to-accent p-2 rounded-lg transition-transform duration-300 group-hover:scale-110">
                        <FaRocket className="text-white h-6 w-6" />
                    </div>
                    <span className="text-2xl font-bold text-text-base">Realm IQ</span>
                </Link>
                <p className="max-w-md mx-auto text-sm text-text-muted">
                    The future of team productivity, unified in a single, powerful platform.
                </p>
                <div className="flex justify-center gap-6 mt-8">
                    <a href="#" aria-label="Twitter" className="text-text-muted hover:text-accent transition-colors"><FaTwitter size={24} /></a>
                    <a href="#" aria-label="GitHub" className="text-text-muted hover:text-accent transition-colors"><FaGithub size={24} /></a>
                    <a href="#" aria-label="LinkedIn" className="text-text-muted hover:text-accent transition-colors"><FaLinkedin size={24} /></a>
                </div>
            </div>
            <div className="border-t border-white/10 py-8 text-center text-sm text-text-muted">
                &copy; {new Date().getFullYear()} Realm IQ. All rights reserved.
            </div>
      </footer>
      </div>
    </div>
  );
};

export default HomePage;