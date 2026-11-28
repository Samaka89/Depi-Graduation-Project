import { useState } from "react";
import { NavLink } from "react-router-dom";
import ThemeToggle from "../ThemeToggle";
import {
  Leaf,
  ArrowRight,
  Recycle,
  CalendarPlus,
  Gift,
  Truck,
  Package,
  Award,
  ShieldCheck,
  BarChart3,
  Cpu,
  ChevronDown,
  Mail,
  Phone,
  MapPin,
  Menu,
  X,
} from "lucide-react";

const STATS = [
  { num: "1.2M+", label: "Tons Recycled" },
  { num: "45K+", label: "Active Users" },
  { num: "98%", label: "Sorting Accuracy" },
  { num: "250+", label: "City Partners" },
];

const STEPS = [
  {
    icon: Package,
    title: "1. Smart Bin Request",
    desc: "Choose recycling bins tailored to your waste categories and request delivery in seconds.",
  },
  {
    icon: Truck,
    title: "2. Scheduled Pickup",
    desc: "Pick your saved address, waste type, and preferred time window for doorstep collection.",
  },
  {
    icon: Award,
    title: "3. Earn Eco Points",
    desc: "Every completed pickup rewards you with Eco Points redeemable in your rewards catalog.",
  },
];

const CATEGORIES = [
  { icon: Package, title: "Paper & Cardboard", desc: "Cartons, newspapers, and clean office paper baling." },
  { icon: Recycle, title: "Plastics", desc: "PET bottles, HDPE containers, and clean plastic sorting." },
  { icon: ShieldCheck, title: "Metals", desc: "Aluminum cans, steel, and scrap metal recovery." },
  { icon: Cpu, title: "Electronics & Glass", desc: "Safe disposal for e-waste, batteries, and glass." },
];

const FAQS = [
  {
    q: "How fast can I get recycling bins delivered?",
    a: "Once your bin request is approved by the team, delivery is scheduled to your saved address within 48 hours.",
  },
  {
    q: "How do I earn Eco Points?",
    a: "Every pickup request you schedule earns Eco Points automatically as soon as collection is marked Completed.",
  },
  {
    q: "Can I cancel or reschedule a pickup?",
    a: "Yes! Any pickup in Pending or Confirmed status can be cancelled anytime from your Pickup History page.",
  },
  {
    q: "How do I track my requests?",
    a: "Your personal dashboard shows live status updates for every pickup and bin delivery request.",
  },
];

export default function HomePage({ user, dark, toggleDark }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="home-wrap">
      {/* Navbar */}
      <header className="home-nav">
        <div className="home-container home-nav-inner">
          <NavLink to="/" className="home-brand">
            <Leaf size={28} />
            <span>
              Gaya<b>Loop</b>
            </span>
          </NavLink>

          <nav className={`home-links ${menuOpen ? "open" : ""}`}>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How It Works</a>
            <a href="#benefits" onClick={() => setMenuOpen(false)}>Benefits</a>
            <a href="#categories" onClick={() => setMenuOpen(false)}>Categories</a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
            {!user && (
              <NavLink to="/auth" className="home-nav-mobile-auth" onClick={() => setMenuOpen(false)}>
                Sign In / Get Started
              </NavLink>
            )}
          </nav>

          <div className="home-actions">
            <ThemeToggle dark={dark} onToggle={toggleDark} />
            {user ? (
              <NavLink to="/" className="primary home-cta-compact">
                Dashboard <ArrowRight size={16} />
              </NavLink>
            ) : (
              <>
                <NavLink to="/auth" className="secondary home-signin-btn">
                  Sign In
                </NavLink>
                <NavLink to="/auth" className="primary home-cta-compact">
                  Get Started <ArrowRight size={16} />
                </NavLink>
              </>
            )}
            <button
              type="button"
              className="hamb"
              aria-label="Toggle menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="home-hero">
        <div className="home-container home-hero-grid">
          <div className="home-hero-text">
            <span className="home-pill">Smart Recycling Logistics</span>
            <h1>
              Transforming Waste into <span>Clean Impact</span>
            </h1>
            <p className="muted">
              Schedule doorstep pickups, request smart recycling bins, and track your environmental
              points in one clean platform.
            </p>
            <div className="home-hero-btns">
              <NavLink to={user ? "/bin-requests" : "/auth"} className="primary">
                Request Bin <ArrowRight size={16} />
              </NavLink>
              <NavLink to={user ? "/schedule" : "/auth"} className="secondary">
                <CalendarPlus size={16} /> Schedule Pickup
              </NavLink>
            </div>
          </div>

          <div className="home-scorecard">
            <div className="home-score-top">
              <b>Live Green Scorecard</b>
              <span>A+ Impact</span>
            </div>
            <div className="home-bar-row">
              <div>
                <span>Carbon Reduction</span>
                <b>85%</b>
              </div>
              <div className="home-bar">
                <div style={{ width: "85%" }} />
              </div>
            </div>
            <div className="home-bar-row">
              <div>
                <span>Circular Recovery</span>
                <b>92%</b>
              </div>
              <div className="home-bar orange">
                <div style={{ width: "92%" }} />
              </div>
            </div>
            <div className="home-score-mini">
              <div>
                <strong>24.5k</strong>
                <small>CO2 Saved (kg)</small>
              </div>
              <div>
                <strong>$12k</strong>
                <small>Eco Rewards</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="home-stats-band">
        <div className="home-container home-stats-grid">
          {STATS.map((s) => (
            <div key={s.label}>
              <strong>{s.num}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="home-section" id="how-it-works">
        <div className="home-container">
          <div className="home-sec-head">
            <span className="home-pill">Process</span>
            <h2>Simple, Transparent, Impactful</h2>
            <p className="muted">Three quick steps to turn everyday recyclables into rewards.</p>
          </div>
          <div className="home-grid-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="panel home-card">
                  <div className="home-icon-box">
                    <Icon size={26} />
                  </div>
                  <h3>{step.title}</h3>
                  <p className="muted">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="home-section alt" id="benefits">
        <div className="home-container">
          <div className="home-sec-head">
            <span className="home-pill">Benefits</span>
            <h2>Why Gaya Loop?</h2>
          </div>
          <div className="home-grid-3">
            <div className="panel home-card featured">
              <Recycle size={30} />
              <h3>Zero-Friction Recycling</h3>
              <p>Book pickups in under a minute from your saved home or work addresses.</p>
            </div>
            <div className="panel home-card">
              <BarChart3 size={28} className="home-benefit-icon" />
              <h3>Real-Time Tracking</h3>
              <p className="muted">Follow every pickup and bin request status live from your dashboard.</p>
            </div>
            <div className="panel home-card">
              <Gift size={28} color="#FF6F00" />
              <h3>Rewards Program</h3>
              <p className="muted">Earn Eco Points automatically whenever your collection is completed.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="home-section" id="categories">
        <div className="home-container">
          <div className="home-sec-head">
            <span className="home-pill">Categories</span>
            <h2>Waste Streams We Collect</h2>
          </div>
          <div className="home-grid-4">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="panel home-card">
                  <div className="home-icon-box small">
                    <Icon size={22} />
                  </div>
                  <h3>{c.title}</h3>
                  <p className="muted">{c.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="home-section alt" id="faq">
        <div className="home-container home-faq-box">
          <div className="home-sec-head">
            <span className="home-pill">FAQ</span>
            <h2>Got Questions? We&apos;ve Got Answers.</h2>
          </div>
          <div className="home-faq-list">
            {FAQS.map((item) => (
              <details key={item.q} className="home-faq-item">
                <summary>
                  <span>{item.q}</span>
                  <ChevronDown size={18} />
                </summary>
                <p className="muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="home-cta">
        <div className="home-container">
          <h2>Ready to Recycle Smarter?</h2>
          <p>Create your free account and schedule your first green pickup today.</p>
          <NavLink to="/auth" className="home-cta-btn">
            Get Started Free <ArrowRight size={16} />
          </NavLink>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="home-container home-footer-grid">
          <div>
            <div className="home-brand light">
              <Leaf size={24} />
              <span>GayaLoop</span>
            </div>
            <p>Powering cleaner cities with smart recycling logistics.</p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <a href="#how-it-works">How It Works</a>
            <a href="#categories">Categories</a>
            <a href="#faq">FAQ</a>
          </div>
          <div>
            <h4>Contact</h4>
            <span><Mail size={14} /> info@greeneco.com</span>
            <span><Phone size={14} /> +20 100 123 4567</span>
            <span><MapPin size={14} /> Cairo, Egypt</span>
          </div>
        </div>
        <div className="home-footer-bottom">
          © {new Date().getFullYear()} Gaya Loop — Smart Recycling Platform.
        </div>
      </footer>
    </div>
  );
}
