// ============================================================================
// OWNER: MOHAMED — CLIENT: LANDING PAGE
// ============================================================================
import { useState } from "react";
import { NavLink } from "react-router-dom";
import ThemeToggle from "../ThemeToggle";
import { useLang } from "../i18n";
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
  Languages,
} from "lucide-react";

export default function HomePage({ user, dark, toggleDark }) {
  const { lang, toggleLang, t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);

  const stats = [
    { num: "1.2M+", label: t("statTons") },
    { num: "45K+", label: t("statUsers") },
    { num: "98%", label: t("statAccuracy") },
    { num: "250+", label: t("statPartners") },
  ];

  const steps = [
    { icon: Package, title: t("step1Title"), desc: t("step1Desc") },
    { icon: Truck, title: t("step2Title"), desc: t("step2Desc") },
    { icon: Award, title: t("step3Title"), desc: t("step3Desc") },
  ];

  const categories = [
    { icon: Package, title: t("cat1Title"), desc: t("cat1Desc") },
    { icon: Recycle, title: t("cat2Title"), desc: t("cat2Desc") },
    { icon: ShieldCheck, title: t("cat3Title"), desc: t("cat3Desc") },
    { icon: Cpu, title: t("cat4Title"), desc: t("cat4Desc") },
  ];

  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
  ];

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
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
              {t("navHow")}
            </a>
            <a href="#benefits" onClick={() => setMenuOpen(false)}>
              {t("navBenefits")}
            </a>
            <a href="#categories" onClick={() => setMenuOpen(false)}>
              {t("navCategories")}
            </a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>
              {t("navFaq")}
            </a>
            {!user && (
              <NavLink to="/auth" className="home-nav-mobile-auth" onClick={() => setMenuOpen(false)}>
                {t("signIn")} / {t("navGetStarted")}
              </NavLink>
            )}
          </nav>

          <div className="home-actions">
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLang}
              title="Switch language"
            >
              <Languages size={15} /> {lang === "ar" ? "EN" : "عربي"}
            </button>
            <ThemeToggle dark={dark} onToggle={toggleDark} />
            {user ? (
              <NavLink to="/" className="primary home-cta-compact">
                {t("navDashboard")} <ArrowRight size={16} className="rtl-flip" />
              </NavLink>
            ) : (
              <>
                <NavLink to="/auth" className="secondary home-signin-btn">
                  {t("signIn")}
                </NavLink>
                <NavLink to="/auth" className="primary home-cta-compact">
                  {t("navGetStarted")} <ArrowRight size={16} className="rtl-flip" />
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
            <span className="home-pill">{t("heroPill")}</span>
            <h1>
              {t("heroTitlePrefix")} <span>{t("heroTitleAccent")}</span>
            </h1>
            <p className="muted">{t("heroDesc")}</p>
            <div className="home-hero-btns">
              <NavLink to={user ? "/bin-requests" : "/auth"} className="primary">
                {t("heroReqBin")} <ArrowRight size={16} className="rtl-flip" />
              </NavLink>
              <NavLink to={user ? "/schedule" : "/auth"} className="secondary">
                <CalendarPlus size={16} /> {t("heroSchedPickup")}
              </NavLink>
            </div>
          </div>

          <div className="home-scorecard">
            <div className="home-score-top">
              <b>{t("scoreTitle")}</b>
              <span>{t("scoreBadge")}</span>
            </div>
            <div className="home-bar-row">
              <div>
                <span>{t("scoreCarbon")}</span>
                <b>85%</b>
              </div>
              <div className="home-bar">
                <div style={{ width: "85%" }} />
              </div>
            </div>
            <div className="home-bar-row">
              <div>
                <span>{t("scoreCircular")}</span>
                <b>92%</b>
              </div>
              <div className="home-bar orange">
                <div style={{ width: "92%" }} />
              </div>
            </div>
            <div className="home-score-mini">
              <div>
                <strong>24.5k</strong>
                <small>{t("scoreCo2")}</small>
              </div>
              <div>
                <strong>$12k</strong>
                <small>{t("scoreRewards")}</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="home-stats-band">
        <div className="home-container home-stats-grid">
          {stats.map((s) => (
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
            <span className="home-pill">{t("procPill")}</span>
            <h2>{t("procTitle")}</h2>
            <p className="muted">{t("procDesc")}</p>
          </div>
          <div className="home-grid-3">
            {steps.map((step) => {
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
            <span className="home-pill">{t("benPill")}</span>
            <h2>{t("benTitle")}</h2>
          </div>
          <div className="home-grid-3">
            <div className="panel home-card featured">
              <Recycle size={30} />
              <h3>{t("ben1Title")}</h3>
              <p>{t("ben1Desc")}</p>
            </div>
            <div className="panel home-card">
              <BarChart3 size={28} className="home-benefit-icon" />
              <h3>{t("ben2Title")}</h3>
              <p className="muted">{t("ben2Desc")}</p>
            </div>
            <div className="panel home-card">
              <Gift size={28} color="#FF6F00" />
              <h3>{t("ben3Title")}</h3>
              <p className="muted">{t("ben3Desc")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="home-section" id="categories">
        <div className="home-container">
          <div className="home-sec-head">
            <span className="home-pill">{t("catPill")}</span>
            <h2>{t("catTitle")}</h2>
          </div>
          <div className="home-grid-4">
            {categories.map((c) => {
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
            <span className="home-pill">{t("navFaq")}</span>
            <h2>{t("faqTitle")}</h2>
          </div>
          <div className="home-faq-list">
            {faqs.map((item) => (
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
          <h2>{t("ctaTitle")}</h2>
          <p>{t("ctaDesc")}</p>
          <NavLink to="/auth" className="home-cta-btn">
            {t("ctaBtn")} <ArrowRight size={16} className="rtl-flip" />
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
            <p>{t("footerTag")}</p>
          </div>
          <div>
            <h4>{t("footerLinks")}</h4>
            <a href="#how-it-works">{t("navHow")}</a>
            <a href="#categories">{t("navCategories")}</a>
            <a href="#faq">{t("navFaq")}</a>
          </div>
          <div>
            <h4>{t("footerContact")}</h4>
            <span>
              <Mail size={14} /> info@greeneco.com
            </span>
            <span>
              <Phone size={14} /> +20 100 123 4567
            </span>
            <span>
              <MapPin size={14} /> Cairo, Egypt
            </span>
          </div>
        </div>
        <div className="home-footer-bottom">
          © {new Date().getFullYear()} {t("footerRights")}
        </div>
      </footer>
    </div>
  );
}
