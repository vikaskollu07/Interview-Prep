import { EcommerceConfig } from "../components/EcommerceDashboardPreview";
import { AiSaasConfig } from "../components/AiSaasPreview";
import { PortfolioConfig } from "../components/PortfolioPreview";
import { BusinessConfig } from "../components/BusinessSitePreview";

export interface ProjectFiles {
  "App.tsx": string;
  "styles.css": string;
  "schema.sql": string;
}

export function buildEcommerceCode(config: EcommerceConfig): string {
  const storeName = config.storeName.trim() || "NovaCart";
  const category = config.category.trim() || "Electronics";
  const style = config.dashboardStyle || "operations";

  return `import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { DollarSign, ShoppingBag, Package, TrendingUp, Radio } from 'lucide-react';

const REVENUE_DATA = [
  { day: 'Mon', revenue: 4200, margin: 1470 },
  { day: 'Tue', revenue: 5100, margin: 1785 },
  { day: 'Wed', revenue: 4850, margin: 1690 },
  { day: 'Thu', revenue: 6400, margin: 2240 },
  { day: 'Fri', revenue: 7900, margin: 2765 },
  { day: 'Sat', revenue: 9200, margin: 3220 },
  { day: 'Sun', revenue: 8450, margin: 2955 },
];

export default function EcommerceDashboard() {
  const [dashboardStyle, setDashboardStyle] = useState<'operations' | 'executive' | 'storefront' | 'omnichannel'>('${style}');
  const [liveStream, setLiveStream] = useState(true);
  const [ordersCount, setOrdersCount] = useState(380);

  useEffect(() => {
    if (!liveStream) return;
    const id = setInterval(() => setOrdersCount((n) => n + 1), 3500);
    return () => clearInterval(id);
  }, [liveStream]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-3xl font-black">${storeName}</h1>
          <p className="text-zinc-400 text-sm">${category} · {dashboardStyle.toUpperCase()} Dashboard</p>
        </div>
        <div className="flex items-center gap-2">
          {(['operations', 'executive', 'storefront', 'omnichannel'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setDashboardStyle(s)}
              className={\`px-3 py-1.5 rounded-lg text-xs font-bold \${dashboardStyle === s ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'}\`}
            >
              {s}
            </button>
          ))}
          <button
            onClick={() => setLiveStream((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold flex items-center gap-1.5"
          >
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            {liveStream ? 'Live ON' : 'Live OFF'}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800">
          <div className="flex justify-between text-zinc-400 text-xs">Revenue <DollarSign className="w-4 h-4" /></div>
          <div className="text-2xl font-black mt-2">${config.currency}47,231</div>
        </div>
        <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800">
          <div className="flex justify-between text-zinc-400 text-xs">Orders <ShoppingBag className="w-4 h-4" /></div>
          <div className="text-2xl font-black mt-2">{ordersCount}</div>
        </div>
        <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800">
          <div className="flex justify-between text-zinc-400 text-xs">AOV <TrendingUp className="w-4 h-4" /></div>
          <div className="text-2xl font-black mt-2">${config.currency}124</div>
        </div>
        <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800">
          <div className="flex justify-between text-zinc-400 text-xs">Low Stock <Package className="w-4 h-4" /></div>
          <div className="text-2xl font-black mt-2">2 items</div>
        </div>
      </div>

      ${config.widgets.analytics ? `<div className="p-6 bg-zinc-900 rounded-2xl border border-zinc-800 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={REVENUE_DATA}>
            <XAxis dataKey="day" stroke="#71717a" />
            <YAxis stroke="#71717a" />
            <Tooltip />
            <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="#10b98133" />
          </AreaChart>
        </ResponsiveContainer>
      </div>` : "// Analytics widget disabled"}
    </div>
  );
}
`;
}

export function buildAiSaasCode(config: AiSaasConfig): string {
  const brandName = config.brandName.trim() || "CopyPulse AI";
  const audience = config.audience.trim() || "Founders & modern decision makers";
  const animeTheme = config.animeTheme || "Cyberpunk Neo-Tokyo";

  return `import React, { useState } from 'react';
import { Megaphone, Wand2, Clapperboard } from 'lucide-react';

export default function AgencyAdStudio() {
  const [company, setCompany] = useState('${brandName}');
  const [offer, setOffer] = useState('');
  const [campaign, setCampaign] = useState<any>(null);

  const handleGenerateCampaign = async () => {
    const res = await fetch('/api/gemini/generate-ad-campaign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brandName: company,
        industry: 'Technology',
        productOffer: offer,
        keyBenefit: 'Measurable speed & ROI',
        audience: '${audience}',
        framework: 'AIDA',
        tone: '${config.defaultTone}',
        cta: 'Get Started Today',
        animeTheme: '${animeTheme}',
      }),
    });
    const data = await res.json();
    setCampaign(data.campaign);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-8 max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-black flex items-center gap-2">
        <Megaphone className="text-purple-400" /> ${brandName} Ad Agency Studio
      </h1>
      <input
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        placeholder="Client Company Name"
        className="w-full p-3 bg-zinc-900 border border-zinc-800 rounded-xl"
      />
      <textarea
        value={offer}
        onChange={(e) => setOffer(e.target.value)}
        placeholder="Describe client product & promotional offer for ${audience}..."
        className="w-full p-4 bg-zinc-900 border border-zinc-800 rounded-2xl"
      />
      <button onClick={handleGenerateCampaign} className="px-6 py-3 bg-purple-500 text-white rounded-xl font-bold flex items-center gap-2">
        <Wand2 className="w-4 h-4" /> Generate Ad Campaign & 1-Min Commercial
      </button>
      {campaign && (
        <div className="space-y-4">
          <div className="p-5 bg-zinc-900 rounded-2xl border border-zinc-800">
            <h2 className="text-xl font-black">{campaign.campaignTitle}</h2>
            <p className="text-sm text-emerald-400">{campaign.tagline}</p>
            <p className="text-xs text-zinc-400 mt-2">{campaign.strategicAngle}</p>
          </div>
          {campaign.adVariants?.map((v: any, i: number) => (
            <div key={i} className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800">
              <span className="text-xs font-bold text-purple-400">{v.platform} ({v.framework})</span>
              <h3 className="font-bold text-white">{v.headline}</h3>
              <p className="text-xs text-zinc-300 mt-1">{v.primaryText}</p>
            </div>
          ))}
          <div className="p-4 bg-zinc-900 rounded-2xl border border-pink-500/30 space-y-2">
            <div className="text-sm font-bold flex items-center gap-1.5">
              <Clapperboard className="w-4 h-4 text-pink-400" /> 60s Commercial Script
            </div>
            {campaign.storyboard?.scenes?.map((s: any, i: number) => (
              <div key={i} className="text-xs text-zinc-300">
                [{s.timeRange}] {s.title} — SUPER: {s.onScreenSuper} | VO: "{s.caption}"
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
`;
}

export function buildPortfolioCode(config: PortfolioConfig): string {
  const fullName = config.fullName.trim() || "Alex Rivera";
  const role = config.role.trim() || "Full-Stack Software Engineer";
  const bio =
    config.bio.trim() ||
    "Designing and shipping resilient, accessible web applications and AI-powered developer tools.";
  const email = config.email.trim() || "alex@riveradev.io";
  const style = config.style || "bento";
  const availability = config.availability || "Open to Work";

  return `import React, { useState } from 'react';
import { Github, ArrowUpRight, Mail, Terminal } from 'lucide-react';

const PROJECTS = [
  { title: 'CloudSync Engine', category: 'Full-Stack', stack: ['TypeScript', 'Node.js', 'Redis'] },
  { title: 'VisionFlow 3D Studio', category: 'Frontend', stack: ['React', 'Three.js', 'Tailwind'] },
  { title: 'PromptLab Evaluator', category: 'AI', stack: ['Next.js', 'Gemini API', 'Recharts'] },
];

export default function Portfolio() {
  const [style, setStyle] = useState<'bento' | 'terminal' | 'editorial'>('${style}');
  const [filter, setFilter] = useState('All');

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-12 max-w-5xl mx-auto space-y-10">
      <div className="flex items-center justify-between">
        <span className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-xs">${availability}</span>
        <div className="flex gap-2">
          {(['bento', 'terminal', 'editorial'] as const).map((s) => (
            <button key={s} onClick={() => setStyle(s)} className="px-3 py-1 rounded-lg bg-zinc-900 text-xs font-bold">
              {s}
            </button>
          ))}
        </div>
      </div>

      <header className="space-y-4">
        <span className="text-blue-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
          {style === 'terminal' && <Terminal className="w-3.5 h-3.5" />} ${role}
        </span>
        <h1 className="text-5xl font-black">${fullName}</h1>
        <p className="text-zinc-400 max-w-2xl">${bio}</p>
        <a href="mailto:${email}" className="inline-flex items-center gap-2 text-sm font-bold text-blue-400">
          <Mail className="w-4 h-4" /> ${email}
        </a>
      </header>

      <div className="flex gap-2">
        {['All', 'Full-Stack', 'Frontend', 'AI'].map((cat) => (
          <button key={cat} onClick={() => setFilter(cat)} className="px-4 py-1.5 rounded-xl bg-zinc-900 text-xs font-bold">
            {cat}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PROJECTS.filter((p) => filter === 'All' || p.category === filter).map((p) => (
          <div key={p.title} className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-4">
            <h2 className="text-xl font-bold">{p.title}</h2>
            <div className="flex gap-2 flex-wrap">
              {p.stack.map((t) => <span key={t} className="px-2 py-1 bg-zinc-800 rounded text-xs">{t}</span>)}
            </div>
            <div className="flex gap-4 text-xs text-blue-400">
              <span className="flex items-center gap-1"><Github className="w-4 h-4" /> Code</span>
              <span className="flex items-center gap-1"><ArrowUpRight className="w-4 h-4" /> Case Study</span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
`;
}

export function buildBusinessSiteCode(config: BusinessConfig): string {
  const name = config.businessName.trim() || "Aura Studio";
  const type = config.businessType.trim() || "Digital Agency";
  const tagline =
    config.tagline.trim() ||
    "We provide world-class solutions tailored for your unique business needs. Let's build something great together.";
  const ctaLabel = config.ctaLabel.trim() || "Start Your Project";
  const initialLetter = name[0]?.toUpperCase() || "A";
  const style = config.style || "saas";

  return `import React, { useState } from 'react';
import { ArrowRight, Check, Mail, Star } from 'lucide-react';

export default function BusinessLandingPage() {
  const [annual, setAnnual] = useState(true);
  const [seats, setSeats] = useState(12);
  const estimatedRoi = seats * 270;

  return (
    <div className="min-h-screen ${style === "agency" ? "bg-zinc-950 text-white" : "bg-white text-zinc-900"} font-sans">
      <nav className="sticky top-0 z-50 backdrop-blur-md p-6 flex justify-between items-center border-b border-zinc-200/20">
        <div className="text-2xl font-black tracking-tighter text-emerald-600 flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white text-sm">
            ${initialLetter}
          </div>
          ${name.toUpperCase()}
        </div>
        <div className="hidden md:flex gap-8 text-sm font-bold text-zinc-500">
          <a href="#services">Solutions</a>
          <a href="#pricing">Pricing & ROI</a>
          <a href="#contact">Contact</a>
        </div>
        <button className="px-5 py-2 bg-emerald-500 text-zinc-950 rounded-full text-sm font-bold">Get Quote</button>
      </nav>

      <header className="max-w-5xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold mb-6">
          <Star className="w-3 h-3 fill-current" /> ${style.toUpperCase()} · ${type}
        </div>
        <h1 className="text-6xl font-black tracking-tight mb-6">
          Empowering Your <span className="text-emerald-500">${type}</span> with Innovation
        </h1>
        <p className="text-lg text-zinc-500 max-w-2xl mx-auto mb-10">${tagline}</p>
        <a href="#contact" className="px-8 py-4 bg-emerald-500 text-zinc-950 rounded-full font-bold inline-flex items-center gap-2">
          ${ctaLabel} <ArrowRight className="w-5 h-5" />
        </a>
      </header>

      <section id="pricing" className="py-16 max-w-4xl mx-auto px-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-black">ROI Forecast: \${estimatedRoi}/mo ({seats} seats)</h2>
          <button onClick={() => setAnnual((v) => !v)} className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold">
            {annual ? 'Annual (20% Off)' : 'Monthly'}
          </button>
        </div>
        <input type="range" min={2} max={60} value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="w-full" />
      </section>

      <section id="services" className="py-16 max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        {['Strategy', 'Design', 'Growth'].map((service) => (
          <div key={service} className="p-8 border border-zinc-200/20 rounded-3xl">
            <Check className="w-6 h-6 text-emerald-500 mb-4" />
            <h3 className="text-xl font-bold">{service}</h3>
          </div>
        ))}
      </section>

      <section id="contact" className="py-16 bg-zinc-900 text-white rounded-[48px] mx-6 my-8 p-10">
        <div className="flex items-center gap-3">
          <Mail className="w-6 h-6" />
          <span>hello@${name.toLowerCase().replace(/\s+/g, "")}.com</span>
        </div>
      </section>
    </div>
  );
}
`;
}

export function getInitialProjectFiles(
  projectId: string,
  ecomConfig: EcommerceConfig,
  saasConfig?: AiSaasConfig,
  portfolioConfig?: PortfolioConfig,
  businessConfig?: BusinessConfig
): ProjectFiles {
  if (projectId === "e-commerce") {
    return {
      "App.tsx": buildEcommerceCode(ecomConfig),
      "styles.css": `@import "tailwindcss";

:root {
  --dashboard-bg: #09090b;
  --card-bg: #18181b;
  --accent: #10b981;
}

.dashboard-card {
  background: var(--card-bg);
  border: 1px solid #27272a;
  border-radius: 1rem;
}
`,
      "schema.sql": getSchemaBoilerplate("e-commerce"),
    };
  }

  if (projectId === "ai-saas") {
    return {
      "App.tsx": buildAiSaasCode(
        saasConfig || {
          brandName: "CopyPulse AI",
          defaultFormat: "Social Post",
          defaultTone: "Energetic",
          audience: "Tech founders & product builders",
          animeTheme: "Cyberpunk Neo-Tokyo",
        }
      ),
      "styles.css": `@import "tailwindcss";

.studio-glow {
  box-shadow: 0 0 40px rgba(139, 92, 246, 0.15);
}
`,
      "schema.sql": `CREATE TABLE generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(128) NOT NULL,
  prompt TEXT NOT NULL,
  format VARCHAR(50) NOT NULL,
  tone VARCHAR(50) NOT NULL,
  output TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`,
    };
  }

  if (projectId === "portfolio") {
    return {
      "App.tsx": buildPortfolioCode(
        portfolioConfig || {
          fullName: "Alex Rivera",
          role: "Full-Stack Software Engineer",
          bio: "Designing and shipping resilient, accessible web applications and AI-powered developer tools.",
          location: "San Francisco, CA",
          email: "alex@riveradev.io",
          accent: "blue",
          style: "bento",
          availability: "Open to Work",
        }
      ),
      "styles.css": `@import "tailwindcss";

html {
  scroll-behavior: smooth;
}
`,
      "schema.sql": `CREATE TABLE contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name VARCHAR(255) NOT NULL,
  sender_email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`,
    };
  }

  return {
    "App.tsx": buildBusinessSiteCode(
      businessConfig || {
        businessName: "Aura Studio",
        businessType: "Digital Agency",
        tagline:
          "We provide world-class solutions tailored for your unique business needs. Let's build something great together.",
        ctaLabel: "Start Your Project",
        accent: "emerald",
        style: "saas",
      }
    ),
    "styles.css": `@import "tailwindcss";

body {
  font-family: Inter, system-ui, sans-serif;
}
`,
    "schema.sql": `CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  selected_service VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`,
  };
}

export function getSchemaBoilerplate(projectId: string): string {
  if (projectId === "e-commerce") {
    return `-- E-Commerce Dashboard PostgreSQL Schema
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'customer',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Pending',
  total_amount NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_products_category ON products(category);
`;
  }
  return getInitialProjectFiles(projectId, {
    storeName: "NovaCart",
    category: "Electronics",
    currency: "$",
    accent: "emerald",
    dashboardStyle: "operations",
    widgets: { analytics: true, orders: true, inventory: true, topProducts: true },
  })["schema.sql"];
}
