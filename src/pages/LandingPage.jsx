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
      duration: 750,
      easing: 'ease-out-cubic',
      once: true,
      offset: 50,
    });
  }, []);

  const isClientLoggedIn = Boolean(sessions.client);
  const dashboardPath = isClientLoggedIn ? '/client' : '/client/login';

  return (
    <div className="min-h-screen bg-[#F2E6D4]/45 text-slate-900 font-sans overflow-x-hidden">
      {/* Fixed Responsive Light Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5A010E] text-white shadow-sm">
              <Radio className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">VIZtags</span>
          </a>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-[#5A010E] transition-colors">Workflow</a>
            <a href="#accuracy" className="hover:text-[#5A010E] transition-colors">Features</a>
            <a href="#hardware" className="hover:text-[#5A010E] transition-colors">Hardware</a>
            <a href="#industries" className="hover:text-[#5A010E] transition-colors">Industries</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to={dashboardPath}
              className="hidden md:inline-flex items-center gap-2 rounded-xl bg-[#5A010E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#43010A] transition-colors"
            >
              {isClientLoggedIn ? 'Dashboard' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu (includes Sign In button) */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200/80 bg-white px-4 py-3 space-y-2 text-sm font-medium text-slate-700">
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Workflow
            </a>
            <a
              href="#accuracy"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Features
            </a>
            <a
              href="#hardware"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Hardware
            </a>
            <a
              href="#industries"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Industries
            </a>
            <Link
              to={dashboardPath}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#5A010E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#43010A] transition-colors"
            >
              {isClientLoggedIn ? 'Dashboard' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </header>

      {/* Light Minimal Hero Section */}
      <section className="relative pt-28 pb-20 sm:pt-36 sm:pb-28 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F2E6D4]/30">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <div data-aos="fade-down" className="inline-flex items-center gap-2 rounded-full border border-[#5A010E]/20 bg-[#F2E6D4] px-3.5 py-1 text-xs font-medium text-[#5A010E]">
            <span className="h-2 w-2 rounded-full bg-[#5A010E] animate-pulse" />
            UHF RFID Inventory System
          </div>

          <h1
            data-aos="fade-up"
            data-aos-delay="100"
            className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.12]"
          >
            Smart Inventory.{' '}
            <span className="text-[#5A010E]">Zero Manual Counts.</span>
          </h1>

          <p
            data-aos="fade-up"
            data-aos-delay="200"
            className="mt-4 text-sm sm:text-base text-slate-500 max-w-lg mx-auto"
          >
            Tag, encode, scan, and verify physical stock in seconds.
          </p>

          <div data-aos="fade-up" data-aos-delay="300" className="mt-8 flex justify-center">
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5A010E] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#5A010E]/20 hover:bg-[#43010A] hover:-translate-y-0.5 transition-all"
            >
              {isClientLoggedIn ? 'Open Dashboard' : 'Get Started'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Pure Vector Animated RFID Live Card (No Image) */}
          <div
            data-aos="zoom-in"
            data-aos-delay="350"
            className="mt-14 mx-auto max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xl shadow-slate-200/60 text-left"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2E6D4] text-[#5A010E]">
                  <span className="absolute inset-0 rounded-xl border border-indigo-400 animate-pulse-ring" />
                  <Radio className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Live RFID Session</p>
                  <p className="text-xs text-slate-400">Duplicate-read filter active</p>
                </div>
              </div>
              <span className="rounded-full bg-[#F2E6D4] px-2.5 py-1 text-xs font-medium text-[#5A010E]">
                100% Matched
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {[
                { epc: 'E28011700000020112345601', item: '18K Solitaire Ring', qty: 'Verified' },
                { epc: 'E28011700000020112345602', item: '22K Gold Necklace', qty: 'Verified' },
                { epc: 'E28011700000020112345603', item: 'Platinum Bracelet', qty: 'Verified' },
              ].map((row) => (
                <div
                  key={row.epc}
                  className="flex items-center justify-between rounded-xl bg-slate-50/80 px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span className="font-medium text-slate-800">{row.item}</span>
                  </div>
                  <span className="hidden sm:inline font-mono text-slate-400">{row.epc}</span>
                  <span className="font-semibold text-[#5A010E]">{row.qty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Minimal Workflow with AOS */}
      <section id="workflow" className="scroll-mt-16 py-16 sm:py-20 border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {[
              { icon: Tags, title: 'Tag EPC', sub: 'Unique 96-bit IDs', delay: 0 },
              { icon: Printer, title: 'Print Label', sub: 'ZPL RFID encode', delay: 100 },
              { icon: ScanLine, title: 'Scan Stock', sub: 'Reader sessions', delay: 200 },
              { icon: Boxes, title: 'Verify', sub: 'Instant stock match', delay: 300 },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  data-aos="fade-up"
                  data-aos-delay={step.delay}
                  className="rounded-2xl border border-slate-200/80 bg-[#F2E6D4]/45 p-5 text-center hover:bg-white hover:shadow-md transition-all"
                >
                  <div className="mx-auto mb-3 h-11 w-11 rounded-xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{step.sub}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Platform Highlights with AOS */}
      <section id="accuracy" className="scroll-mt-16 py-16 sm:py-20 border-t border-slate-200/70 bg-[#F2E6D4]/45">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div data-aos="fade-up" className="text-center mb-10">
            <h2 className="text-2xl font-bold text-slate-900">Built for Accuracy</h2>
            <p className="mt-1.5 text-sm text-slate-500">Automated checks at every scan, print, and stock movement.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: 'Isolated Business Data',
                sub: 'Strict tenant-level boundaries for every store.',
                delay: 0,
              },
              {
                icon: Zap,
                title: 'Duplicate Read Filter',
                sub: 'Smart scan windows prevent double-counting.',
                delay: 100,
              },
              {
                icon: Bell,
                title: 'Instant Alerts & Logs',
                sub: 'Low stock, print errors, and audit trails.',
                delay: 200,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  data-aos="fade-up"
                  data-aos-delay={item.delay}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center"
                >
                  <div className="mb-4 h-11 w-11 rounded-xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{item.sub}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="py-14 border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          {[
            { stat: '10x', label: 'Faster Stock Audits', delay: 0 },
            { stat: '96-bit', label: 'GS1 UHF EPC Standard', delay: 100 },
            { stat: '100%', label: 'Client Data Isolation', delay: 200 },
          ].map((m) => (
            <div key={m.label} data-aos="fade-up" data-aos-delay={m.delay}>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#5A010E]">{m.stat}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">{m.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hardware Integration Section */}
      <section id="hardware" className="scroll-mt-16 py-16 sm:py-20 border-t border-slate-200/70 bg-[#F2E6D4]/45">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div data-aos="fade-up" className="text-center mb-10">
            <h2 className="text-2xl font-bold text-slate-900">Hardware Ready</h2>
            <p className="mt-1.5 text-sm text-slate-500">Built for standard UHF RFID readers and thermal encoders.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              data-aos="fade-right"
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col items-center text-center"
            >
              <div className="flex flex-col items-center gap-2 mb-4">
                <div className="h-10 w-10 rounded-xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center">
                  <ScanLine className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">RFID Readers</h3>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {['Handheld', 'Fixed Gate', 'Desktop USB', 'TCP/IP & LLRP', 'SDK Bridge'].map((tag) => (
                  <span key={tag} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1 text-xs text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div
              data-aos="fade-left"
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col items-center text-center"
            >
              <div className="flex flex-col items-center gap-2 mb-4">
                <div className="h-10 w-10 rounded-xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center">
                  <Printer className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">RFID Printers</h3>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {['ZPL II (^RFW,H)', 'Ethernet 9100', 'USB / Wi-Fi', 'Encode Verify', 'Auto Retry'].map((tag) => (
                  <span key={tag} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1 text-xs text-slate-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Target Businesses (Spacious 3x2 Grid, Crisp Short Text) */}
      <section id="industries" className="scroll-mt-16 py-20 sm:py-24 border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div data-aos="fade-up" className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Built For Every Store</h2>
            <p className="mt-2 text-sm text-slate-500">Tailored RFID tracking for physical inventory businesses.</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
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
                  data-aos-delay={idx * 80}
                  className="group rounded-2xl border border-slate-200/80 bg-[#F2E6D4]/45 p-4 sm:p-7 flex flex-col items-center text-center gap-3 hover:bg-white hover:border-[#5A010E]/40 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl bg-[#F2E6D4] text-[#5A010E] flex items-center justify-center group-hover:bg-[#5A010E] group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">{item.label}</h3>
                    <p className="mt-1 text-[11px] sm:text-sm text-slate-500 leading-snug">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full-Width Light CTA Section */}
      <section className="relative overflow-hidden w-full border-t border-[#5A010E]/15 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/80 py-16 sm:py-24">
        {/* Subtle decorative light orbs */}
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-indigo-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-violet-200/35 blur-3xl" />

        <div data-aos="zoom-in" className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#5A010E]/20/80 px-3 py-1 text-xs font-medium text-[#5A010E] shadow-sm">
            <Radio className="h-3.5 w-3.5" />
            Start in Minutes
          </span>
          <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Ready to Digitize Your Stock?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-500">
            Tag, encode, scan, and verify inventory from one clean dashboard.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5A010E] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#5A010E]/20 hover:bg-[#43010A] hover:-translate-y-0.5 transition-all"
            >
              {isClientLoggedIn ? 'Go to Dashboard' : 'Launch VIZtags'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Back to Top
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/70 bg-white py-6 text-center text-xs text-slate-400">
        VIZtags • RFID Inventory Management System
      </footer>
    </div>
  );
}
