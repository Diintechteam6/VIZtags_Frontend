import React from 'react';
import { Link } from 'react-router-dom';
import loginSideImg from '../assets/login-side.jpg';

export default function LoginVisual({ badge, title, subtitle }) {
  return (
    <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[540px] flex flex-col justify-between p-8 sm:p-10 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-100">
      {/* Full-bleed background image */}
      <img
        src={loginSideImg}
        alt="VizTags RFID Inventory"
        className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
      />

      {/* Soft top & bottom readability overlay (Oat #F2E6D4 + Oxblood #5A010E + Sun #F5C542) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#F2E6D4]/85 via-white/10 to-[#F2E6D4]/95 pointer-events-none" />

      {/* Top Overlay Header */}
      <div className="relative z-10 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden bg-[#FDF6E9] p-0.5 shadow-sm shrink-0">
            <img src="/viztags-logo.jpg" alt="VizTags" className="h-full w-full object-contain rounded-lg" />
          </div>
          <span className="text-lg font-bold text-[#5A010E]">VizTags</span>
        </Link>
        <span className="rounded-full bg-[#F5C542] px-3 py-1 text-[11px] font-bold text-[#5A010E] shadow-sm">
          {badge}
        </span>
      </div>

      {/* Bottom Overlay Text */}
      <div className="relative z-10 mt-auto pt-36">
        <p className="text-sm font-bold text-[#5A010E]">{title}</p>
        <p className="mt-1 text-xs text-[#5A010E]/75">{subtitle}</p>
      </div>
    </div>
  );
}
