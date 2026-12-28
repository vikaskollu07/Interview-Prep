import React, { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  Inbox,
  Layers,
  Mail,
  Phone,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";

export type BusinessSiteStyle = "saas" | "agency" | "local";

export interface BusinessConfig {
  businessName: string;
  businessType: string;
  tagline: string;
  ctaLabel: string;
  accent: "emerald" | "blue" | "purple" | "amber";
  style?: BusinessSiteStyle;
}

interface CapturedLead {
  id: string;
  name: string;
  email: string;
  planOrService: string;
  budget: string;
  notes: string;
  createdAt: string;
}

interface BusinessSitePreviewProps {
  config: BusinessConfig;
  onConfigChange?: (updates: Partial<BusinessConfig>) => void;
  onNotify?: (message: string, type?: "success" | "error" | "info") => void;
}

const BUSINESS_ACCENTS: Record<
  BusinessConfig["accent"],
  {
    text: string;
    bg: string;
    pill: string;
    iconBg: string;
    btnBg: string;
    btnHover: string;
    ring: string;
  }
> = {
  emerald: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconBg: "bg-emerald-100 text-emerald-600",
    btnBg: "bg-emerald-500 text-zinc-950",
    btnHover: "hover:bg-emerald-400",
    ring: "ring-emerald-500",
  },
  blue: {
    text: "text-blue-600",
    bg: "bg-blue-600",
    pill: "bg-blue-50 text-blue-700 border-blue-200",
    iconBg: "bg-blue-100 text-blue-600",
    btnBg: "bg-blue-600 text-white",
    btnHover: "hover:bg-blue-500",
    ring: "ring-blue-500",
  },
  purple: {
    text: "text-purple-600",
    bg: "bg-purple-600",
    pill: "bg-purple-50 text-purple-700 border-purple-200",
    iconBg: "bg-purple-100 text-purple-600",
    btnBg: "bg-purple-600 text-white",
    btnHover: "hover:bg-purple-500",
    ring: "ring-purple-500",
  },
  amber: {
    text: "text-amber-600",
    bg: "bg-amber-600",
    pill: "bg-amber-50 text-amber-700 border-amber-200",
    iconBg: "bg-amber-100 text-amber-600",
    btnBg: "bg-amber-500 text-zinc-950",
    btnHover: "hover:bg-amber-400",
    ring: "ring-amber-500",
  },
};

const PRICING_TIERS = [
  {
    id: "Starter",
    monthly: 490,
    desc: "Fast launch foundation for growing teams.",
    features: ["Core landing & funnel setup", "Analytics + conversion tracking", "Weekly sync"],
  },
  {
    id: "Growth",
    monthly: 1490,
    badge: "Most Popular",
    desc: "Full design + engineering velocity every month.",
    features: ["Dedicated design & engineering pod", "A/B experiments & CRM sync", "48h turnaround"],
  },
  {
    id: "Enterprise",
    monthly: 3490,
    desc: "Custom SLAs, multi-region rollout, and priority support.",
    features: ["Custom integrations & SSO", "Dedicated solutions architect", "24/7 priority SLA"],
  },
];

const FAQS_BY_STYLE: Record<BusinessSiteStyle, { q: string; a: string }[]> = {
  saas: [
    {
      q: "How quickly can our team onboard and go live?",
      a: "Most teams connect their workspace and launch production workflows within 48 hours with zero downtime.",
    },
    {
      q: "Can we switch plans or adjust team seats anytime?",
      a: "Yes. Upgrade, downgrade, or adjust seat counts instantaneously with automatic pro-rated billing.",
    },
    {
      q: "What security & compliance standards are supported?",
      a: "All workspaces ship with TLS 1.3 encryption, SSO/SAML, audit logs, and role-based access controls.",
    },
  ],
  agency: [
    {
      q: "What happens after I request a custom quote?",
      a: "Within one business day we deliver a clear scope roadmap, sprint timeline, and transparent fixed pricing.",
    },
    {
      q: "Do we own 100% of the code and design assets?",
      a: "Always. Every Figma file, repository commit, and deployment script transfers directly to your organization.",
    },
    {
      q: "Can you integrate with our existing engineering team?",
      a: "Yes—we join your Slack, Linear, and GitHub workflows seamlessly.",
    },
  ],
  local: [
    {
      q: "Do you support same-week bookings and walk-ins?",
      a: "Yes! Reserve online in under 60 seconds or call our front desk for same-day availability.",
    },
    {
      q: "Are estimates and consultations free?",
      a: "Every initial assessment and itemized quote is 100% complimentary with no hidden fees.",
    },
    {
      q: "What service areas and hours do you cover?",
      a: "We serve the entire metro region Monday–Saturday from 8:00 AM to 7:00 PM.",
    },
  ],
};

export const BusinessSitePreview: React.FC<BusinessSitePreviewProps> = ({
  config,
  onConfigChange,
  onNotify,
}) => {
  const servicesRef = useRef<HTMLElement>(null);
  const pricingRef = useRef<HTMLElement>(null);
  const workRef = useRef<HTMLElement>(null);
  const faqRef = useRef<HTMLElement>(null);
  const contactRef = useRef<HTMLElement>(null);

  const [localStyle, setLocalStyle] = useState<BusinessSiteStyle>(config.style || "saas");
  const [selectedService, setSelectedService] = useState("Growth");
  const [annualBilling, setAnnualBilling] = useState(true);
  const [teamSeats, setTeamSeats] = useState(12);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteBudget, setQuoteBudget] = useState("$5k – $15k");
  const [quoteEmail, setQuoteEmail] = useState("");

  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSent, setContactSent] = useState(false);

  const [leads, setLeads] = useState<CapturedLead[]>([]);
  const [showLeads, setShowLeads] = useState(false);

  const activeStyle = config.style || localStyle;
  const accent = BUSINESS_ACCENTS[config.accent] || BUSINESS_ACCENTS.emerald;
  const name = config.businessName.trim() || "Aura Studio";
  const type = config.businessType.trim() || "Digital Agency";
  const tagline =
    config.tagline.trim() ||
    "We provide world-class solutions tailored for your unique business needs. Let's build something great together.";
  const ctaLabel = config.ctaLabel.trim() || "Start Your Project";

  const scrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleStyleSwitch = (style: BusinessSiteStyle) => {
    setLocalStyle(style);
    onConfigChange?.({ style });
    const labelMap: Record<BusinessSiteStyle, string> = {
      saas: "Modern SaaS",
      agency: "Creative Agency",
      local: "Local & Retail Pro",
    };
    onNotify?.(`Switched landing page template to ${labelMap[style]}`, "info");
  };

  const estimatedMonthlySavings = useMemo(() => {
    const baseHoursSavedPerSeat = 6;
    return teamSeats * baseHoursSavedPerSeat * 45;
  }, [teamSeats]);

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteEmail.trim()) {
      onNotify?.("Please enter your work email for the quote.", "error");
      return;
    }
    const lead: CapturedLead = {
      id: `lead-${Date.now()}`,
      name: quoteEmail.split("@")[0],
      email: quoteEmail.trim(),
      planOrService: selectedService,
      budget: quoteBudget,
      notes: `Requested ${selectedService} quote (${annualBilling ? "Annual" : "Monthly"} · ${teamSeats} seats)`,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setLeads((prev) => [lead, ...prev]);
    setQuoteOpen(false);
    setQuoteEmail("");
    onNotify?.(`Custom ${selectedService} quote (${quoteBudget}) captured in Live Leads!`, "success");
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim()) {
      onNotify?.("Please provide your name and email address.", "error");
      return;
    }
    const lead: CapturedLead = {
      id: `lead-${Date.now()}`,
      name: contactName.trim(),
      email: contactEmail.trim(),
      planOrService: selectedService,
      budget: annualBilling ? "Annual Plan" : "Monthly Plan",
      notes: contactMessage.trim() || `Interested in ${selectedService}`,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setLeads((prev) => [lead, ...prev]);
    setContactSent(true);
    setContactName("");
    setContactEmail("");
    setContactMessage("");
    onNotify?.(`Thanks! ${name} captured your inquiry in Live Leads.`, "success");
  };

  const handleExportLeadsCsv = () => {
    const header = "Name,Email,Package,Budget,Time,Notes";
    const rows = leads.map(
      (l) =>
        `"${l.name}","${l.email}","${l.planOrService}","${l.budget}","${l.createdAt}","${l.notes.replace(/"/g, "'")}"`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.toLowerCase().replace(/\s+/g, "-")}-leads.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify?.("Exported captured leads CSV!", "success");
  };

  const faqs = FAQS_BY_STYLE[activeStyle];

  return (
    <div
      className={`min-h-screen ${
        activeStyle === "agency" ? "bg-zinc-950 text-white" : "bg-white text-zinc-900"
      } font-sans pt-12`}
    >
      {/* Template Style Bar */}
      <div className="bg-zinc-900 text-white px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "saas", label: "Modern SaaS", icon: Zap },
            { id: "agency", label: "Creative Agency", icon: Sparkles },
            { id: "local", label: "Local & Retail Pro", icon: Store },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleStyleSwitch(item.id as BusinessSiteStyle)}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  active ? accent.btnBg : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowLeads((p) => !p)}
          className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-bold flex items-center gap-1.5"
        >
          <Inbox className="w-3.5 h-3.5 text-emerald-400" />
          Captured Leads ({leads.length})
        </button>
      </div>

      {/* Live Captured Leads Drawer */}
      {showLeads && (
        <div className="bg-zinc-900 text-white border-b border-zinc-800 px-6 py-4">
          <div className="max-w-5xl mx-auto space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold flex items-center gap-2">
                <Inbox className="w-4 h-4 text-emerald-400" />
                Real-Time Lead Pipeline ({leads.length})
              </div>
              <div className="flex items-center gap-2">
                {leads.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportLeadsCsv}
                    className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Export CSV
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowLeads(false)}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
            {leads.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Submit a quote or contact message below to watch live CRM leads appear here immediately.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {leads.map((lead) => (
                  <div key={lead.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{lead.name}</span>
                      <span className="text-[10px] text-emerald-400">{lead.planOrService}</span>
                    </div>
                    <div className="text-[11px] text-zinc-400">{lead.email}</div>
                    <p className="text-[11px] text-zinc-300 pt-1">{lead.notes}</p>
                    <div className="text-[10px] text-zinc-500">
                      {lead.budget} · {lead.createdAt}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sticky Navbar */}
      <nav
        className={`sticky top-0 z-10 ${
          activeStyle === "agency"
            ? "bg-zinc-950/90 border-zinc-800"
            : "bg-white/90 border-zinc-100"
        } backdrop-blur-md px-6 py-4 flex justify-between items-center border-b`}
      >
        <div className={`text-xl font-black tracking-tighter ${accent.text} flex items-center gap-2`}>
          <div
            className={`w-8 h-8 ${accent.bg} rounded-lg flex items-center justify-center text-white text-sm`}
          >
            {name[0].toUpperCase()}
          </div>
          {name.toUpperCase()}
        </div>

        <div className="hidden md:flex gap-6 text-sm font-bold text-zinc-500">
          <button type="button" onClick={() => scrollTo(servicesRef)} className="hover:text-emerald-500 transition-colors">
            Solutions
          </button>
          <button type="button" onClick={() => scrollTo(pricingRef)} className="hover:text-emerald-500 transition-colors">
            Pricing & ROI
          </button>
          <button type="button" onClick={() => scrollTo(workRef)} className="hover:text-emerald-500 transition-colors">
            Results
          </button>
          <button type="button" onClick={() => scrollTo(faqRef)} className="hover:text-emerald-500 transition-colors">
            FAQ
          </button>
          <button type="button" onClick={() => scrollTo(contactRef)} className="hover:text-emerald-500 transition-colors">
            Contact
          </button>
        </div>

        <button
          type="button"
          onClick={() => setQuoteOpen(true)}
          className={`px-5 py-2 rounded-full text-sm font-bold transition-all ${accent.btnBg} ${accent.btnHover}`}
        >
          Get Quote
        </button>
      </nav>

      {/* Hero */}
      <header className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-6 border ${accent.pill}`}
        >
          <Star className="w-3 h-3 fill-current" />
          {activeStyle === "saas"
            ? `Trusted ${type} Platform`
            : activeStyle === "agency"
            ? `Award-Winning ${type}`
            : `5.0 Rated Local ${type}`}
        </div>
        <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-[0.95]">
          {activeStyle === "saas" ? (
            <>
              Scale Your <span className={accent.text}>{type}</span> 10x Faster
            </>
          ) : activeStyle === "agency" ? (
            <>
              Bold Craft for <span className={accent.text}>{type}</span> Brands
            </>
          ) : (
            <>
              Your Trusted <span className={accent.text}>{type}</span> Partner
            </>
          )}
        </h1>
        <p
          className={`text-lg max-w-2xl mx-auto mb-10 leading-relaxed ${
            activeStyle === "agency" ? "text-zinc-400" : "text-zinc-500"
          }`}
        >
          {tagline}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            type="button"
            onClick={() => scrollTo(contactRef)}
            className={`px-8 py-4 rounded-full font-bold transition-all flex items-center justify-center gap-2 ${accent.btnBg} ${accent.btnHover}`}
          >
            {ctaLabel}
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollTo(pricingRef)}
            className={`px-8 py-4 border rounded-full font-bold transition-all ${
              activeStyle === "agency"
                ? "bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800"
                : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            Calculate ROI & Pricing
          </button>
        </div>
      </header>

      {/* Services */}
      <section
        ref={servicesRef}
        className={`py-16 ${activeStyle === "agency" ? "bg-zinc-900/50" : "bg-zinc-50"}`}
      >
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-2">
              {activeStyle === "local" ? "Core Services" : "Solutions Built to Convert"}
            </h2>
            <p className="text-zinc-500 text-sm">
              Select a capability below to pre-fill your instant quote request.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: "Strategy", desc: "Roadmaps, positioning, and measurable conversion plans." },
              { title: "Design", desc: "High-trust visual systems and responsive user journeys." },
              { title: "Growth", desc: "Automation, SEO, and performance scaling week over week." },
            ].map((service) => {
              const active = selectedService === service.title;
              return (
                <button
                  key={service.title}
                  type="button"
                  onClick={() => {
                    setSelectedService(service.title);
                    onNotify?.(`Selected "${service.title}" package`, "info");
                  }}
                  className={`text-left p-7 border rounded-[28px] transition-all hover:-translate-y-1 ${
                    activeStyle === "agency"
                      ? `bg-zinc-900 ${active ? "border-white shadow-xl" : "border-zinc-800"}`
                      : `bg-white ${active ? "border-zinc-900 shadow-xl" : "border-zinc-200 hover:shadow-lg"}`
                  }`}
                >
                  <div
                    className={`w-11 h-11 ${accent.iconBg} rounded-2xl flex items-center justify-center mb-5`}
                  >
                    <Layers className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">{service.title}</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed">{service.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Pricing & ROI Calculator */}
      <section ref={pricingRef} className="py-16">
        <div className="max-w-5xl mx-auto px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-2">
                Transparent Plans & Live ROI
              </h2>
              <p className="text-zinc-500 text-sm">
                Adjust team size and billing cadence to forecast real-time return.
              </p>
            </div>

            <div className="flex items-center gap-2 p-1 bg-zinc-100 text-zinc-900 rounded-xl">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  !annualBilling ? "bg-white shadow text-zinc-900" : "text-zinc-500"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  annualBilling ? "bg-zinc-900 text-white shadow" : "text-zinc-500"
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          {/* Interactive ROI Bar */}
          <div
            className={`p-6 rounded-3xl border grid grid-cols-1 md:grid-cols-3 gap-6 items-center ${
              activeStyle === "agency"
                ? "bg-zinc-900 border-zinc-800"
                : "bg-zinc-50 border-zinc-200"
            }`}
          >
            <div className="md:col-span-2 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Team Members / Locations: {teamSeats}</span>
                <span className={accent.text}>Scale Slider</span>
              </div>
              <input
                type="range"
                min={2}
                max={60}
                value={teamSeats}
                onChange={(e) => setTeamSeats(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                  Est. Monthly Value
                </div>
                <div className="text-2xl font-black text-emerald-400">
                  ${estimatedMonthlySavings.toLocaleString()}/mo
                </div>
              </div>
              <TrendingUp className="w-6 h-6 text-emerald-400" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => {
              const price = annualBilling ? Math.round(tier.monthly * 0.8) : tier.monthly;
              const selected = selectedService === tier.id;
              return (
                <div
                  key={tier.id}
                  onClick={() => {
                    setSelectedService(tier.id);
                    onNotify?.(`Selected ${tier.id} plan ($${price}/mo)`, "info");
                  }}
                  className={`p-7 rounded-[28px] border cursor-pointer transition-all flex flex-col justify-between space-y-5 ${
                    activeStyle === "agency"
                      ? `bg-zinc-900 ${selected ? "border-emerald-400 shadow-xl" : "border-zinc-800"}`
                      : `bg-white ${selected ? "border-zinc-900 shadow-xl" : "border-zinc-200 hover:shadow-md"}`
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-lg">{tier.id}</span>
                      {tier.badge && (
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${accent.pill}`}>
                          {tier.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-3xl font-black">
                      ${price.toLocaleString()}
                      <span className="text-xs font-semibold text-zinc-400">/mo</span>
                    </div>
                    <p className="text-xs text-zinc-500">{tier.desc}</p>
                    <ul className="space-y-2 pt-2">
                      {tier.features.map((f) => (
                        <li key={f} className="text-xs flex items-center gap-2">
                          <Check className={`w-4 h-4 flex-shrink-0 ${accent.text}`} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedService(tier.id);
                      setQuoteOpen(true);
                    }}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold ${accent.btnBg} ${accent.btnHover} transition-all`}
                  >
                    Choose {tier.id}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Work / Results */}
      <section
        ref={workRef}
        className={`py-16 ${activeStyle === "agency" ? "bg-zinc-900/50" : "bg-zinc-50"}`}
      >
        <div className="max-w-5xl mx-auto px-6 space-y-10">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-2">Proven Outcomes</h2>
            <p className="text-zinc-500 text-sm">Real client impact delivered by {name}.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { client: "TechFlow SaaS", metric: "+142% Conversions", tag: "Strategy & UI" },
              { client: "Bloom Retail", metric: "3.2s → 0.7s Load", tag: "Performance" },
              { client: "Velo Logistics", metric: "$2.4M New ARR", tag: "Growth Engine" },
            ].map((item) => (
              <div
                key={item.client}
                className={`p-7 border rounded-[28px] space-y-3 ${
                  activeStyle === "agency" ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
                }`}
              >
                <span className={`text-[10px] font-bold uppercase tracking-wider ${accent.text}`}>
                  {item.tag}
                </span>
                <h3 className="text-xl font-bold">{item.client}</h3>
                <p className="text-2xl font-black">{item.metric}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section ref={faqRef} className="py-16">
        <div className="max-w-3xl mx-auto px-6 space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-black tracking-tight">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border overflow-hidden ${
                    activeStyle === "agency" ? "bg-zinc-900 border-zinc-800" : "bg-zinc-50 border-zinc-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-bold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-zinc-500 leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section ref={contactRef} className="py-16 bg-zinc-900 text-white rounded-[40px] mx-6 mb-8 overflow-hidden">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-bold">
              Selected Package: {selectedService}
            </span>
            <h2 className="text-4xl font-black tracking-tight leading-none">
              Ready to grow with {name}?
            </h2>
            <p className="text-zinc-400 text-sm">
              Contact us today for a free consultation. Submitted inquiries appear immediately in your Live Leads drawer.
            </p>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400 font-bold uppercase">Email Us</div>
                  <div className="text-sm font-bold">
                    hello@{name.toLowerCase().replace(/\s+/g, "")}.com
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400 font-bold uppercase">Call Us</div>
                  <div className="text-sm font-bold">+1 (555) 234-5678</div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="bg-white p-7 rounded-[28px] space-y-4 shadow-2xl text-zinc-900"
          >
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm outline-none focus:border-zinc-900"
            />
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm outline-none focus:border-zinc-900"
            />
            <textarea
              rows={3}
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              placeholder={`Tell us about your ${selectedService.toLowerCase()} goals...`}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm outline-none focus:border-zinc-900 resize-none"
            />
            <button
              type="submit"
              className={`w-full py-3.5 ${accent.btnBg} ${accent.btnHover} rounded-2xl font-bold transition-all`}
            >
              {contactSent ? "Lead Captured!" : "Send Message"}
            </button>
          </form>
        </div>
      </section>

      {/* Quote Modal */}
      {quoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm">
          <form
            onSubmit={handleQuoteSubmit}
            className="w-full max-w-md bg-white text-zinc-900 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black">Request a Quote from {name}</h3>
              <button
                type="button"
                onClick={() => setQuoteOpen(false)}
                className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1">Package / Service</label>
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm"
              >
                <option value="Starter">Starter</option>
                <option value="Growth">Growth</option>
                <option value="Enterprise">Enterprise</option>
                <option value="Strategy">Strategy</option>
                <option value="Design">Design</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1">Estimated Budget</label>
              <select
                value={quoteBudget}
                onChange={(e) => setQuoteBudget(e.target.value)}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm"
              >
                <option value="$5k – $15k">$5k – $15k</option>
                <option value="$15k – $35k">$15k – $35k</option>
                <option value="$35k+">$35k+</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-500 mb-1">Work Email</label>
              <input
                type="email"
                value={quoteEmail}
                onChange={(e) => setQuoteEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-zinc-900 text-white rounded-xl font-bold text-sm hover:bg-zinc-800 transition-all"
            >
              Send Quote Request
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
