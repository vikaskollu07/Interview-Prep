import React, { useState } from "react";
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  History,
  Trash2,
  Wand2,
  Film,
  Clapperboard,
  Briefcase,
  Target,
  Zap,
  Download,
  Megaphone,
  Layers,
} from "lucide-react";
import {
  generateAdCampaign,
  generateAnimeScript,
  AdCampaignPackageClient,
} from "../services/geminiService";
import { AnimeVideoStudio } from "./AnimeVideoStudio";

export interface AiSaasConfig {
  brandName: string;
  defaultFormat: "Social Post" | "Launch Email" | "Ad Copy" | "Blog Intro";
  defaultTone: "Energetic" | "Professional" | "Playful" | "Minimal";
  audience: string;
  animeTheme?: "Cyberpunk Neo-Tokyo" | "Sakura Sunset" | "Shonen Lightning" | "Mecha Orbit";
}

interface AiSaasPreviewProps {
  config: AiSaasConfig;
  onNotify?: (message: string, type?: "success" | "error" | "info") => void;
}

const AD_FRAMEWORKS = ["AIDA", "PAS (Pain-Agitate-Solve)", "BAB (Before-After-Bridge)", "Social Proof Drop"] as const;
const AGENCY_TONES = ["Bold & Disruptive", "Luxury Editorial", "Warm & Trustworthy", "High-Energy Gen-Z"] as const;
const ANIME_THEMES = [
  "Cyberpunk Neo-Tokyo",
  "Sakura Sunset",
  "Shonen Lightning",
  "Mecha Orbit",
] as const;

interface ClientPreset {
  id: string;
  label: string;
  brandName: string;
  industry: string;
  productOffer: string;
  keyBenefit: string;
  audience: string;
  cta: string;
  tone: string;
  animeTheme: (typeof ANIME_THEMES)[number];
}

const CLIENT_PRESETS: ClientPreset[] = [
  {
    id: "saas",
    label: "CloudFlow AI (B2B SaaS)",
    brandName: "CloudFlow AI",
    industry: "Enterprise SaaS",
    productOffer: "Automated sprint handoff & AI release notes platform with 14-day free trial",
    keyBenefit: "Cuts weekly engineering sync overhead by 64%",
    audience: "VP Engineering & Series A–C Product Leads",
    cta: "Start 14-Day Free Trial",
    tone: "Bold & Disruptive",
    animeTheme: "Mecha Orbit",
  },
  {
    id: "footwear",
    label: "Kuro Athletics (D2C Drop)",
    brandName: "Kuro Athletics",
    industry: "Performance Sportswear",
    productOffer: "AeroKnit Carbon Runners — 48-hour midnight release with 20% VIP early access",
    keyBenefit: "180g ultralight carbon plate built for sub-3hr marathons",
    audience: "Urban runners, hybrid athletes, sneaker collectors",
    cta: "Shop Limited Drop",
    tone: "High-Energy Gen-Z",
    animeTheme: "Shonen Lightning",
  },
  {
    id: "ev",
    label: "Voltara Motors (Luxury EV)",
    brandName: "Voltara Motors",
    industry: "Electric Mobility",
    productOffer: "Voltara GT 2027 reservation — $100 refundable priority build slot",
    keyBenefit: "510-mile solid-state range and 0–60 mph in 2.6 seconds",
    audience: "Design-conscious executives & performance EV drivers",
    cta: "Reserve Your GT",
    tone: "Luxury Editorial",
    animeTheme: "Cyberpunk Neo-Tokyo",
  },
  {
    id: "beverage",
    label: "Hana Matcha (Canned F&B)",
    brandName: "Hana Matcha",
    industry: "Functional Beverage",
    productOffer: "Zero-crash sparkling Uji matcha — 12-pack starter bundle + free tumbler",
    keyBenefit: "Clean 6-hour L-theanine focus with zero afternoon jitters",
    audience: "Founders, creatives, and remote builders",
    cta: "Claim Starter Bundle",
    tone: "Warm & Trustworthy",
    animeTheme: "Sakura Sunset",
  },
];

const INITIAL_CAMPAIGN: AdCampaignPackageClient = {
  campaignTitle: "ZERO-CRASH FOCUS // LAUNCH WAVE",
  tagline: "Built for builders who refuse the 3 PM slump.",
  strategicAngle:
    "Contrast shaky espresso spikes against calm, sustained creative flow—paired with a tangible starter bundle offer to minimize first-order friction.",
  targetPersona: "Remote founders, engineers, and studio designers tired of caffeine jitters",
  creativeDirection: {
    visualVibe: "Warm golden-hour skyline transitioning into crisp kinetic callouts",
    pacing: "Fast 2-second hook cut followed by smooth 15-second rhythmic builds",
    audioCue: "Lo-fi ambient chord swell dropping into a confident bass pulse at 0:30",
  },
  hooks: [
    {
      angle: "Contrast Hook",
      headline: "Stop borrowing tomorrow's energy from your third espresso.",
      openingLine: "Why do most productivity drinks spike you for 40 minutes and crash you for 4 hours?",
    },
    {
      angle: "Metric Proof",
      headline: "6 hours of calm focus. Zero jitters.",
      openingLine: "First-harvest Uji matcha paired with sparkling yuzu—engineered for deep work.",
    },
    {
      angle: "Offer Urgency",
      headline: "Your desk ritual just got upgraded.",
      openingLine: "Order the 12-pack Starter Bundle this week and get our matte travel tumbler free.",
    },
  ],
  adVariants: [
    {
      platform: "Meta / Instagram Reels",
      framework: "PAS",
      headline: "6-Hour Clean Focus Without the Crash",
      primaryText:
        "3 PM brain fog ruins your best work. Hana Matcha blends ceremonial Uji leaves with L-theanine for steady, jitter-free clarity. Grab the 12-pack starter bundle + free tumbler today.",
      cta: "Claim Starter Bundle",
    },
    {
      platform: "TikTok / YouTube Shorts",
      framework: "AIDA",
      headline: "POV: You quit the 3 PM caffeine crash",
      primaryText:
        "Crisp fizz, zero sugar, 6 hours of locked-in flow. Tested by late-night designers and founders.",
      cta: "Shop Launch Bundle",
    },
    {
      platform: "Google Search Ad",
      framework: "Direct Offer",
      headline: "Hana Sparkling Matcha | 6-Hr Calm Focus | Free Tumbler Bundle",
      primaryText:
        "Clean plant-based energy with L-theanine. No jitters, zero added sugar. Free shipping on your 12-pack starter kit.",
      cta: "Claim Offer",
    },
  ],
  storyboard: {
    episodeTitle: "GOLDEN HOUR FLOW",
    animeStyle: "Sakura Sunset",
    brandName: "Hana Matcha",
    ctaLabel: "Claim Starter Bundle",
    scenes: [
      {
        sceneNumber: "01",
        timeRange: "0:00 - 0:15",
        title: "The 3 PM Wall",
        japaneseTag: "第1幕 // 停滞",
        onScreenSuper: "TIRED OF THE 3 PM CRASH?",
        mood: "cyberpunk_tokyo",
        cameraMotion: "pan_left",
        visualDirection: "Neon rain reflects off a cluttered desk as espresso cups pile up.",
        caption: "Still trading 40 minutes of buzz for a four-hour afternoon crash?",
      },
      {
        sceneNumber: "02",
        timeRange: "0:15 - 0:30",
        title: "The Clean Ritual",
        japaneseTag: "第2幕 // 覚醒",
        onScreenSuper: "6 HOURS CALM CLARITY",
        mood: "sakura_sunset",
        cameraMotion: "float_up",
        visualDirection: "Golden light breaks over rooftop sakura as a chilled can cracks open.",
        caption: "Meet Hana Matcha—ceremonial Uji clarity paired with crisp sparkling yuzu.",
      },
      {
        sceneNumber: "03",
        timeRange: "0:30 - 0:45",
        title: "Deep Work Velocity",
        japaneseTag: "第3幕 // 集中",
        onScreenSuper: "ZERO SUGAR · L-THEANINE FUEL",
        mood: "shonen_lightning",
        cameraMotion: "speed_lines",
        visualDirection: "Electric gold aura surrounds the creator shipping work at peak flow.",
        caption: "Six uninterrupted hours of locked-in output—without the jitters.",
      },
      {
        sceneNumber: "04",
        timeRange: "0:45 - 1:00",
        title: "Starter Bundle Drop",
        japaneseTag: "第4幕 // 特典",
        onScreenSuper: "12-PACK + FREE TUMBLER",
        mood: "sakura_sunset",
        cameraMotion: "zoom_in",
        visualDirection: "Warm sunset hero frame locks onto the brand offer and CTA end-card.",
        caption: "Claim your 12-pack starter bundle today and get our matte tumbler free.",
        ctaText: "Claim Starter Bundle",
      },
    ],
  },
};

export const AiSaasPreview: React.FC<AiSaasPreviewProps> = ({ config, onNotify }) => {
  const [viewTab, setViewTab] = useState<"campaign" | "video">("campaign");

  // Agency Client Brief State
  const [companyName, setCompanyName] = useState<string>(
    config.brandName.trim() && config.brandName !== "CopyPulse AI"
      ? config.brandName.trim()
      : "Hana Matcha"
  );
  const [industry, setIndustry] = useState<string>("Functional Beverage");
  const [productOffer, setProductOffer] = useState<string>(
    "Zero-crash sparkling Uji matcha — 12-pack starter bundle + free tumbler"
  );
  const [keyBenefit, setKeyBenefit] = useState<string>(
    config.audience.trim()
      ? "Clean 6-hour L-theanine focus with zero afternoon jitters"
      : "Clean 6-hour L-theanine focus with zero afternoon jitters"
  );
  const [audience, setAudience] = useState<string>(
    config.audience.trim() || "Founders, creatives, and remote builders"
  );
  const [framework, setFramework] = useState<string>(AD_FRAMEWORKS[0]);
  const [tone, setTone] = useState<string>(AGENCY_TONES[2]);
  const [cta, setCta] = useState<string>("Claim Starter Bundle");
  const [animeTheme, setAnimeTheme] = useState<string>(config.animeTheme || "Sakura Sunset");

  const [campaign, setCampaign] = useState<AdCampaignPackageClient>(INITIAL_CAMPAIGN);
  const [history, setHistory] = useState<{ id: string; brand: string; data: AdCampaignPackageClient }[]>([
    { id: "init", brand: "Hana Matcha", data: INITIAL_CAMPAIGN },
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecuttingVideo, setIsRecuttingVideo] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const agencyTitle = config.brandName.trim() || "CopyPulse Agency Studio";

  const applyPreset = (preset: ClientPreset) => {
    setCompanyName(preset.brandName);
    setIndustry(preset.industry);
    setProductOffer(preset.productOffer);
    setKeyBenefit(preset.keyBenefit);
    setAudience(preset.audience);
    setCta(preset.cta);
    setTone(preset.tone);
    setAnimeTheme(preset.animeTheme);
    onNotify?.(`Loaded client brief for ${preset.brandName}`, "info");
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onNotify?.("Copied ad asset to clipboard!", "success");
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleGenerateFullCampaign = async () => {
    if (!companyName.trim() || !productOffer.trim()) {
      onNotify?.("Please enter a client company name and product offer.", "error");
      return;
    }
    setIsGenerating(true);
    try {
      const result = await generateAdCampaign({
        brandName: companyName.trim(),
        industry: industry.trim() || "Consumer & SaaS",
        productOffer: productOffer.trim(),
        keyBenefit: keyBenefit.trim() || "Measurable performance and quality",
        audience: audience.trim() || "Modern buyers",
        framework,
        tone,
        cta: cta.trim() || "Get Started",
        animeTheme,
      });

      setCampaign(result);
      setHistory((prev) => [{ id: `camp-${Date.now()}`, brand: companyName.trim(), data: result }, ...prev]);
      onNotify?.(`Built full ad campaign & 1-min commercial for ${companyName.trim()}!`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate ad campaign";
      onNotify?.(msg, "error");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRecutCommercialVideo = async () => {
    setIsRecuttingVideo(true);
    try {
      const summaryContent = [
        `Campaign: ${campaign.campaignTitle}`,
        `Offer: ${productOffer}`,
        `Proof: ${keyBenefit}`,
        campaign.adVariants[0]?.primaryText || "",
      ].join("\n");

      const nextStoryboard = await generateAnimeScript({
        brandName: companyName.trim() || "Brand",
        content: summaryContent,
        tone,
        animeTheme,
        ctaLabel: cta.trim() || "Get Started",
      });
      setCampaign((prev) => ({ ...prev, storyboard: nextStoryboard }));
      setViewTab("video");
      onNotify?.(`Re-cut 1-min commercial in "${animeTheme}" style!`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to re-cut commercial video";
      onNotify?.(msg, "error");
    } finally {
      setIsRecuttingVideo(false);
    }
  };

  const handleExportDeck = () => {
    const md = [
      `# ${campaign.campaignTitle}`,
      `**Client:** ${companyName} (${industry})`,
      `**Tagline:** ${campaign.tagline}`,
      `**Target Persona:** ${campaign.targetPersona}`,
      `**Strategic Angle:** ${campaign.strategicAngle}`,
      ``,
      `## Creative Direction`,
      `- Visual Vibe: ${campaign.creativeDirection.visualVibe}`,
      `- Pacing: ${campaign.creativeDirection.pacing}`,
      `- Audio Cue: ${campaign.creativeDirection.audioCue}`,
      ``,
      `## Scroll-Stopping Hooks`,
      ...campaign.hooks.map((h) => `- **[${h.angle}]** ${h.headline}\n  > ${h.openingLine}`),
      ``,
      `## Platform Ad Variants`,
      ...campaign.adVariants.map(
        (v) =>
          `### ${v.platform} (${v.framework})\n- **Headline:** ${v.headline}\n- **Copy:** ${v.primaryText}\n- **CTA:** ${v.cta}\n`
      ),
      `## 60-Second Commercial Script (${campaign.storyboard.animeStyle})`,
      ...campaign.storyboard.scenes.map(
        (s) =>
          `### Act ${s.sceneNumber} (${s.timeRange}) — ${s.title}\n- **On-Screen Super:** ${s.onScreenSuper || "N/A"}\n- **Visual:** ${s.visualDirection}\n- **Voiceover:** "${s.caption}"\n`
      ),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${companyName.toLowerCase().replace(/\s+/g, "-")}-ad-campaign.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.("Downloaded complete Client Ad Deck (.md)!", "success");
  };

  return (
    <div className="min-h-full bg-zinc-950 text-white p-6 pt-16 space-y-6">
      {/* Agency Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-purple-500/20 border border-purple-500/30 rounded-2xl flex items-center justify-center text-purple-400">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">{agencyTitle}</h1>
            <p className="text-xs text-zinc-400">
              Pro Ad Agency & 1-Minute Commercial Video Director
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewTab("campaign")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                viewTab === "campaign"
                  ? "bg-purple-500 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Agency Ad Deck
            </button>
            <button
              type="button"
              onClick={() => setViewTab("video")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                viewTab === "video"
                  ? "bg-purple-500 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              1-Min Commercial Video
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportDeck}
            className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-bold flex items-center gap-1.5 text-zinc-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export Deck .MD
          </button>
        </div>
      </div>

      {/* Quick Company Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
          Sample Client Briefs:
        </span>
        {CLIENT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              companyName === preset.brandName
                ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Agency Client Brief Builder */}
        <div className="p-5 bg-zinc-900/70 border border-zinc-800 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Target className="w-4 h-4 text-purple-400" />
              Client Campaign Brief
            </h2>
            <span className="text-[10px] text-zinc-500 font-semibold">Live Agency Intake</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Robotics"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
                Industry
              </label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Fintech, SaaS"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
              Product & Core Offer
            </label>
            <textarea
              rows={2}
              value={productOffer}
              onChange={(e) => setProductOffer(e.target.value)}
              placeholder="What are we selling and what is the promotional offer?"
              className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
              Proof Point / Key Differentiator
            </label>
            <input
              type="text"
              value={keyBenefit}
              onChange={(e) => setKeyBenefit(e.target.value)}
              placeholder="e.g. 64% faster onboarding, 510-mile range"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
              Target Buyer Persona
            </label>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Who makes the buying decision?"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
                Copy Framework
              </label>
              <select
                value={framework}
                onChange={(e) => setFramework(e.target.value)}
                className="w-full px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
              >
                {AD_FRAMEWORKS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
                Brand Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
              >
                {AGENCY_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
                Primary CTA
              </label>
              <input
                type="text"
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="e.g. Book a Demo"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">
                Commercial Style
              </label>
              <select
                value={animeTheme}
                onChange={(e) => setAnimeTheme(e.target.value)}
                className="w-full px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white outline-none focus:border-purple-500"
              >
                {ANIME_THEMES.map((theme) => (
                  <option key={theme} value={theme}>
                    {theme}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateFullCampaign}
              className="w-full py-3 bg-purple-500 hover:bg-purple-400 disabled:opacity-60 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(168,85,247,0.3)]"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Directing Full Ad Campaign...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  Generate Ad Campaign & 1-Min Video
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isRecuttingVideo}
              onClick={handleRecutCommercialVideo}
              className="w-full py-2.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 disabled:opacity-60 text-emerald-300 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
            >
              {isRecuttingVideo ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Re-cutting 60s Reel...
                </>
              ) : (
                <>
                  <Clapperboard className="w-3.5 h-3.5" />
                  Re-cut 1-Min Video in "{animeTheme}"
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right 2 Columns: Full Agency Ad Deck OR 1-Min Commercial Video */}
        <div className="lg:col-span-2 space-y-5">
          {viewTab === "video" ? (
            <AnimeVideoStudio
              storyboard={campaign.storyboard}
              onUpdateStoryboard={(nextStoryboard) =>
                setCampaign((prev) => ({ ...prev, storyboard: nextStoryboard }))
              }
              onNotify={onNotify}
            />
          ) : (
            <>
              {/* Campaign Strategy Header Card */}
              <div className="p-5 bg-zinc-900/70 border border-zinc-800 rounded-2xl space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                      Agency Creative Brief · {companyName}
                    </span>
                    <h2 className="text-xl font-black text-white mt-0.5">
                      {campaign.campaignTitle}
                    </h2>
                    <p className="text-xs text-emerald-400 font-semibold mt-1">
                      "{campaign.tagline}"
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewTab("video")}
                    className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                  >
                    <Film className="w-3.5 h-3.5" />
                    Watch 1-Min Commercial
                  </button>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-950 border border-zinc-800 p-3.5 rounded-xl">
                  <strong className="text-white">Strategic Angle: </strong>
                  {campaign.strategicAngle}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                  <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                    <div className="text-zinc-500 font-bold uppercase text-[10px]">Visual Direction</div>
                    <div className="text-zinc-200 mt-1">{campaign.creativeDirection.visualVibe}</div>
                  </div>
                  <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                    <div className="text-zinc-500 font-bold uppercase text-[10px]">Edit Pacing</div>
                    <div className="text-zinc-200 mt-1">{campaign.creativeDirection.pacing}</div>
                  </div>
                  <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                    <div className="text-zinc-500 font-bold uppercase text-[10px]">Audio / Score Cue</div>
                    <div className="text-zinc-200 mt-1">{campaign.creativeDirection.audioCue}</div>
                  </div>
                </div>
              </div>

              {/* 3 Tested Scroll-Stopping Hooks */}
              <div className="p-5 bg-zinc-900/70 border border-zinc-800 rounded-2xl space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400" />
                  A/B/C Scroll-Stopping Hooks
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {campaign.hooks.map((hook, idx) => {
                    const key = `hook-${idx}`;
                    return (
                      <div
                        key={key}
                        className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-xl flex flex-col justify-between space-y-2"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase text-amber-400">
                              {hook.angle}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(key, `${hook.headline}\n${hook.openingLine}`)
                              }
                              className="text-zinc-500 hover:text-white"
                              title="Copy hook"
                            >
                              {copiedId === key ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="text-xs font-bold text-white">{hook.headline}</div>
                          <p className="text-[11px] text-zinc-400 leading-relaxed">
                            {hook.openingLine}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Multi-Channel Ready-to-Publish Ad Copy */}
              <div className="p-5 bg-zinc-900/70 border border-zinc-800 rounded-2xl space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-400" />
                  Ready-to-Launch Platform Ad Placements
                </h3>
                <div className="space-y-3">
                  {campaign.adVariants.map((variant, idx) => {
                    const key = `var-${idx}`;
                    const copyAll = `${variant.headline}\n\n${variant.primaryText}\n\nCTA: ${variant.cta}`;
                    return (
                      <div
                        key={key}
                        className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-[10px] font-bold text-purple-300">
                              {variant.platform}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-bold">
                              {variant.framework}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyText(key, copyAll)}
                            className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-[11px] font-bold text-zinc-200 flex items-center gap-1"
                          >
                            {copiedId === key ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            Copy Ad
                          </button>
                        </div>
                        <div className="text-sm font-bold text-white">{variant.headline}</div>
                        <p className="text-xs text-zinc-300 leading-relaxed">{variant.primaryText}</p>
                        <div className="pt-1">
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                            CTA Button: {variant.cta}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Campaign Library History */}
              <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-zinc-400" />
                    Client Campaign History
                  </span>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHistory([])}
                      className="text-[11px] text-zinc-500 hover:text-red-400 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCampaign(item.data);
                        setCompanyName(item.brand);
                      }}
                      className="px-3 py-1.5 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 rounded-xl text-left text-xs"
                    >
                      <span className="font-bold text-purple-300">{item.brand}</span>{" "}
                      <span className="text-zinc-500">· {item.data.campaignTitle}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
