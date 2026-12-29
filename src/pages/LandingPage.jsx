import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { useAuth } from '../context/AuthContext';
import {
  Radio,
  Tags,
  Printer,
  ScanLine,
  Boxes,
  ShieldCheck,
  ArrowRight,
  Zap,
  Bell,
  CheckCircle2,
  Gem,
  ShoppingBag,
  Shirt,
  Cpu,
  Warehouse,
  Store,
  Menu,
  X,
} from 'lucide-react';

export default function LandingPage() {
  const { sessions } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    AOS.init({
      duration: 700,
      easing: 'ease-out-cubic',
      once: true,
      offset: 40,
    });
  }, []);

  const isClientLoggedIn = Boolean(sessions.client);
  const dashboardPath = isClientLoggedIn ? '/client' : '/client/login';

  return (
    <div className="min-h-screen bg-[#040B29] text-slate-100 font-sans overflow-x-hidden selection:bg-[#FF9900] selection:text-[#040B29]">
      {/* Fixed Unified Navy Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#040B29]/85 backdrop-blur-lg border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <img
              src="/viztags-logo.jpg"
              alt="VizTags"
              className="h-9 w-9 rounded-xl object-cover ring-1 ring-[#FF9900]/45 shadow-sm"
            />
            <span className="text-lg font-bold tracking-tight text-white">VizTags</span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#workflow" className="hover:text-[#FFB703] transition-colors">Workflow</a>
            <a href="#features" className="hover:text-[#FFB703] transition-colors">Features</a>
            <a href="#hardware" className="hover:text-[#FFB703] transition-colors">Hardware</a>
            <a href="#industries" className="hover:text-[#FFB703] transition-colors">Industries</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to={dashboardPath}
              className="hidden md:inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9900] to-[#FFB703] px-4 py-2 text-sm font-bold text-[#040B29] shadow-sm hover:brightness-105 transition-all"
            >
              {isClientLoggedIn ? 'Dashboard' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden rounded-lg p-2 text-slate-200 hover:bg-white/10"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#071447] px-4 py-3 space-y-2 text-sm font-medium text-slate-200">
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-white/10">
              Workflow
            </a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-white/10">
              Features
            </a>
            <a href="#hardware" onClick={() => setMobileMenuOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-white/10">
              Hardware
            </a>
            <a href="#industries" onClick={() => setMobileMenuOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-white/10">
              Industries
            </a>
            <Link
              to={dashboardPath}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9900] to-[#FFB703] px-4 py-2.5 text-sm font-bold text-[#040B29]"
            >
              {isClientLoggedIn ? 'Dashboard' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </header>

      {/* Split Hero Section */}
      <section className="relative pt-28 pb-16 sm:pt-36 sm:pb-24 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#1D4ED8]/20 blur-3xl" />
        <div className="pointer-events-none absolute top-24 right-0 h-80 w-80 rounded-full bg-[#FF9900]/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy & Metrics */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div
              data-aos="fade-down"
              className="inline-flex items-center gap-2 rounded-full border border-[#FF9900]/30 bg-[#FF9900]/10 px-3.5 py-1 text-xs font-semibold text-[#FFB703]"
            >
              <span className="h-2 w-2 rounded-full bg-[#FF9900] animate-pulse" />
              UHF RFID Inventory Platform
            </div>

            <h1
              data-aos="fade-up"
              data-aos-delay="80"
              className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
            >
              Smart Inventory.{' '}
              <span className="bg-gradient-to-r from-[#FF9900] to-[#FFD166] bg-clip-text text-transparent">
                Zero Manual Counts.
              </span>
            </h1>

            <p
              data-aos="fade-up"
              data-aos-delay="160"
              className="mt-4 text-sm sm:text-base text-slate-300 max-w-lg mx-auto lg:mx-0 leading-relaxed"
            >
              Tag, encode, scan, and verify physical stock across floors, almeras, and racks in seconds.
            </p>

            {/* Inline Trust Metrics */}
            <div
              data-aos="fade-up"
              data-aos-delay="280"
              className="mt-10 pt-7 border-t border-white/10 grid grid-cols-3 gap-4 max-w-md mx-auto lg:mx-0"
            >
              {[
                { stat: '10x', label: 'Faster Audits' },
                { stat: '96-bit', label: 'UHF EPC' },
                { stat: '100%', label: 'Data Isolated' },
              ].map((m) => (
                <div key={m.label}>
                  <p className="text-xl sm:text-2xl font-extrabold text-[#FFB703]">{m.stat}</p>
                  <p className="text-[11px] text-slate-400 font-medium">{m.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Live RFID Card */}
          <div data-aos="zoom-in" data-aos-delay="200" className="lg:col-span-6">
            <div className="rounded-3xl border border-white/15 bg-[#081548]/90 backdrop-blur-md p-5 sm:p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF9900]/15 text-[#FFB703]">
                    <span className="absolute inset-0 rounded-xl border border-[#FF9900]/40 animate-pulse-ring" />
                    <Radio className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Live RFID Session</p>
                    <p className="text-xs text-slate-400">Duplicate-read filter active</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  100% Matched
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  { epc: 'E28011700000020112345601', item: 'Blue Banarasi Saree', qty: 'Verified' },
                  { epc: 'E28011700000020112345602', item: '18K Solitaire Ring', qty: 'Verified' },
                  { epc: 'E28011700000020112345603', item: '22K Gold Necklace', qty: 'Verified' },
                  { epc: 'E28011700000020112345604', item: 'Platinum Bracelet', qty: 'Verified' },
                ].map((row) => (
                  <div
                    key={row.epc}
                    className="flex items-center justify-between rounded-xl bg-white/[0.05] border border-white/10 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="h-4 w-4 text-[#FFB703] shrink-0" />
                      <span className="font-medium text-white truncate">{row.item}</span>
                    </div>
                    <span className="hidden sm:inline font-mono text-slate-400 text-[11px]">{row.epc}</span>
                    <span className="font-semibold text-emerald-300 shrink-0">{row.qty}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Numbered 4-Step Workflow */}
      <section id="workflow" className="scroll-mt-20 py-14 sm:py-18 border-t border-white/10 bg-[#06103A]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div data-aos="fade-up" className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#FFB703]">Workflow</span>
              <h2 className="text-2xl font-bold text-white mt-1">Four Steps to Full Control</h2>
            </div>
            <p className="text-xs text-slate-400">From tag generation to instant floor verification</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { step: '01', icon: Tags, title: 'Tag EPC', sub: 'Unique 96-bit IDs' },
              { step: '02', icon: Printer, title: 'Print Label', sub: 'ZPL RFID encode' },
              { step: '03', icon: ScanLine, title: 'Scan Stock', sub: 'Reader sessions' },
              { step: '04', icon: Boxes, title: 'Verify', sub: 'Instant stock match' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  data-aos="fade-up"
                  data-aos-delay={idx * 80}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 hover:border-[#FF9900]/40 hover:bg-white/[0.07] transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-10 w-10 rounded-xl bg-[#FF9900]/15 text-[#FFB703] flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-500">{item.step}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{item.sub}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bento Grid: Features + Hardware */}
      <section id="features" className="scroll-mt-20 py-16 sm:py-20 border-t border-white/10 bg-[#040B29]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <div data-aos="fade-up" className="text-center mb-10">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#FFB703]">Platform</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">Built for Accuracy</h2>
              <p className="mt-1.5 text-sm text-slate-400">Automated checks at every scan, print, and stock movement.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Isolated Business Data',
                  sub: 'Strict tenant-level boundaries for every store.',
                },
                {
                  icon: Zap,
                  title: 'Duplicate Read Filter',
                  sub: 'Smart scan windows prevent double-counting.',
                },
                {
                  icon: Bell,
                  title: 'Instant Alerts & Logs',
                  sub: 'Low stock, print errors, and audit trails.',
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    data-aos="fade-up"
                    data-aos-delay={idx * 90}
                    className="rounded-2xl border border-white/10 bg-[#081548]/70 p-6 hover:border-[#FF9900]/40 transition-all"
                  >
                    <div className="mb-4 h-11 w-11 rounded-xl bg-[#FF9900]/15 text-[#FFB703] flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-300/80 leading-relaxed">{item.sub}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hardware Strip */}
          <div id="hardware" className="scroll-mt-20 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div
              data-aos="fade-right"
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#FF9900]/15 text-[#FFB703] flex items-center justify-center shrink-0">
                  <ScanLine className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">RFID Readers</h3>
                  <p className="text-xs text-slate-400">Plug-and-play UHF reader compatibility</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Handheld', 'Fixed Gate', 'Desktop USB', 'TCP/IP & LLRP', 'SDK Bridge'].map((tag) => (
                  <span key={tag} className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-1 text-xs text-slate-200">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div
              data-aos="fade-left"
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#FF9900]/15 text-[#FFB703] flex items-center justify-center shrink-0">
                  <Printer className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">RFID Printers</h3>
                  <p className="text-xs text-slate-400">Direct ZPL thermal encoding &amp; verify</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {['ZPL II (^RFW,H)', 'Ethernet 9100', 'USB / Wi-Fi', 'Encode Verify', 'Auto Retry'].map((tag) => (
                  <span key={tag} className="rounded-lg bg-white/[0.06] border border-white/10 px-3 py-1 text-xs text-slate-200">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industries Grid */}
      <section id="industries" className="scroll-mt-20 py-16 sm:py-20 border-t border-white/10 bg-[#06103A]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div data-aos="fade-up" className="text-center mb-10">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#FFB703]">Industries</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">Built For Every Store</h2>
            <p className="mt-2 text-sm text-slate-400">Tailored RFID tracking for physical inventory businesses.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[
              { icon: Gem, label: 'Jewellery Stores', desc: 'High-value tray audits in seconds.' },
              { icon: ShoppingBag, label: 'Retail & General', desc: 'Fast shelf counts, zero queues.' },
              { icon: Shirt, label: 'Clothing & Apparel', desc: 'Size and style tracking at scale.' },
              { icon: Cpu, label: 'Electronics', desc: 'Unique item-level EPC security.' },
              { icon: Warehouse, label: 'Warehouses', desc: 'Bulk carton and pallet verification.' },
              { icon: Store, label: 'Multi-Store', desc: 'Unified stock across all locations.' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  data-aos="fade-up"
                  data-aos-delay={idx * 70}
                  className="group rounded-2xl border border-white/10 bg-[#081548]/60 p-5 flex items-start gap-3.5 hover:border-[#FF9900]/45 hover:bg-[#0B1C5C]/80 transition-all"
                >
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-[#FF9900]/15 text-[#FFB703] flex items-center justify-center group-hover:bg-[#FF9900] group-hover:text-[#040B29] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{item.label}</h3>
                    <p className="mt-1 text-xs text-slate-400 leading-snug">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Framed Glass CTA Card */}
      <section className="py-16 sm:py-20 border-t border-white/10 bg-[#040B29]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div
            data-aos="zoom-in"
            className="relative overflow-hidden rounded-3xl border border-[#FF9900]/25 bg-gradient-to-br from-[#0A1952] via-[#071447] to-[#040B29] p-8 sm:p-12 text-center shadow-2xl"
          >
            <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#FF9900]/15 blur-3xl" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF9900]/15 border border-[#FF9900]/30 px-3 py-1 text-xs font-semibold text-[#FFB703]">
              <Radio className="h-3.5 w-3.5" />
              Start in Minutes
            </span>
            <h2 className="mt-4 text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Ready to Digitize Your Stock?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-lg mx-auto">
              Tag, encode, scan, and verify inventory from one unified platform.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9900] to-[#FFB703] px-6 py-3 text-sm font-bold text-[#040B29] shadow-lg shadow-[#FF9900]/20 hover:brightness-105 hover:-translate-y-0.5 transition-all"
              >
                {isClientLoggedIn ? 'Go to Dashboard' : 'Launch VizTags'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors"
              >
                Back to Top
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#040B29] py-6 text-center text-xs text-slate-500">
        VizTags • RFID Inventory Management System
      </footer>
    </div>
  );
}
