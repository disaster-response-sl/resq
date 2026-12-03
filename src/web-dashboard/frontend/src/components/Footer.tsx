import React from 'react';
import { Github, Heart, ShieldAlert, Mail, ExternalLink } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 mt-auto border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-28 lg:pb-10">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 mb-3.5">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 p-1.5 flex items-center justify-center shadow-sm">
                <img
                  src="/favicon.png"
                  alt="ResQ Hub Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white tracking-tight">ResQ Hub</h3>
                <p className="text-xs text-slate-400">National Disaster Management Platform</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Disaster-response platform built for Sri Lanka with flood monitoring, SOS dispatch,
              route watch, and relief coordination.
            </p>
          </div>

          {/* Development Team */}
          <div className="md:col-span-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3.5">
              Development Team
            </h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <div>
                <p className="font-semibold text-slate-100">Shalon Fernando</p>
                <p className="text-xs text-slate-400">Lead Software Engineer</p>
              </div>
              <div>
                <p className="font-semibold text-slate-100">Chanupa Athsara</p>
                <p className="text-xs text-slate-400">AI Analytics (External)</p>
              </div>
              <div>
                <p className="font-semibold text-slate-100">Gaindu</p>
                <p className="text-xs text-slate-400">Web Dashboard</p>
              </div>
              <div>
                <p className="font-semibold text-slate-100">Lehan</p>
                <p className="text-xs text-slate-400">Web Dashboard</p>
              </div>
              <div>
                <p className="font-semibold text-slate-100">Pavith</p>
                <p className="text-xs text-slate-400">Web Dashboard</p>
              </div>
            </div>
          </div>

          {/* Platform & Data */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3.5">
              Platform &amp; Data
            </h4>
            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-slate-400 block">Frontend (Vercel)</span>
                <a
                  href="https://resq-five.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors break-all"
                >
                  <span>resq-five.vercel.app</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
              <div>
                <span className="text-slate-400 block">Backend (Render)</span>
                <a
                  href="https://resq-backend-3efi.onrender.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors break-all"
                >
                  <span>resq-backend-3efi.onrender.com</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
              <div>
                <span className="text-slate-400 block">Data Sources</span>
                <p className="text-slate-500">DMC Flood API • Flood Support Public Data API</p>
              </div>
            </div>
          </div>
        </div>

        {/* Notice & Open Source Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
          <div className="bg-amber-950/30 border border-amber-700/30 rounded-2xl p-4 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                Privacy Notice
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Emergency submissions (name, phone, and location) are{' '}
                <strong className="text-amber-300">publicly visible</strong> to relief groups and
                volunteers for rapid coordination. Do not submit personal details if you do not
                wish them shared.
              </p>
            </div>
          </div>

          <div className="bg-emerald-950/25 border border-emerald-700/30 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-1">
                Open Source
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                ResQ is open-source — contributions across frontend, backend, mobile, and UI/UX are
                welcome.
              </p>
            </div>
            <a
              href="https://github.com/disaster-response-sl/resq"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0"
            >
              <Github className="h-4 w-4" />
              <span>Contribute</span>
            </a>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" /> by Development Team
            </span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <a
              href="mailto:shalonfernando52@gmail.com"
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>shalonfernando52@gmail.com</span>
            </a>
          </div>

          <p className="text-center text-slate-500">
            © 2025 ResQ Hub • Built for Sri Lanka&apos;s disaster response
          </p>

          <a
            href="https://github.com/disaster-response-sl/resq"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
          >
            <Github className="w-4 h-4" />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
