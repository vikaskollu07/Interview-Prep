import React, { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Package,
  Search,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Clock,
  ArrowUpRight,
  RefreshCw,
  Radio,
  Download,
  Users,
  Globe,
  Zap,
  Layers,
} from "lucide-react";

export type EcommerceDashboardStyle =
  | "operations"
  | "executive"
  | "storefront"
  | "omnichannel";

export interface EcommerceConfig {
  storeName: string;
  category: string;
  currency: "$" | "€" | "£" | "₹";
  accent: "emerald" | "blue" | "purple" | "amber";
  dashboardStyle: EcommerceDashboardStyle;
  widgets: {
    analytics: boolean;
    orders: boolean;
    inventory: boolean;
    topProducts: boolean;
  };
}

interface OrderItem {
  id: string;
  customer: string;
  product: string;
  channel: "Web Store" | "Mobile App" | "Marketplace" | "Wholesale";
  amount: number;
  status: "Pending" | "Processing" | "Shipped" | "Delivered";
  date: string;
}

interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  sold: number;
}

interface EcommerceDashboardPreviewProps {
  config: EcommerceConfig;
  onStyleChange?: (style: EcommerceDashboardStyle) => void;
  onNotify?: (message: string, type?: "success" | "error" | "info") => void;
}

const ACCENT_STYLES: Record<
  EcommerceConfig["accent"],
  {
    primary: string;
    badgeBg: string;
    badgeText: string;
    buttonBg: string;
    buttonHover: string;
    borderAccent: string;
    barColor: string;
  }
> = {
  emerald: {
    primary: "#10b981",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-400",
    buttonBg: "bg-emerald-500",
    buttonHover: "hover:bg-emerald-400",
    borderAccent: "border-emerald-500/30",
    barColor: "bg-emerald-500",
  },
  blue: {
    primary: "#3b82f6",
    badgeBg: "bg-blue-500/10",
    badgeText: "text-blue-400",
    buttonBg: "bg-blue-500",
    buttonHover: "hover:bg-blue-400",
    borderAccent: "border-blue-500/30",
    barColor: "bg-blue-500",
  },
  purple: {
    primary: "#8b5cf6",
    badgeBg: "bg-purple-500/10",
    badgeText: "text-purple-400",
    buttonBg: "bg-purple-500",
    buttonHover: "hover:bg-purple-400",
    borderAccent: "border-purple-500/30",
    barColor: "bg-purple-500",
  },
  amber: {
    primary: "#f59e0b",
    badgeBg: "bg-amber-500/10",
    badgeText: "text-amber-400",
    buttonBg: "bg-amber-500",
    buttonHover: "hover:bg-amber-400",
    borderAccent: "border-amber-500/30",
    barColor: "bg-amber-500",
  },
};

const DASHBOARD_STYLE_LABELS: { id: EcommerceDashboardStyle; label: string }[] = [
  { id: "operations", label: "Operations Command" },
  { id: "executive", label: "Executive Growth" },
  { id: "storefront", label: "Storefront Pulse" },
  { id: "omnichannel", label: "Multi-Channel Matrix" },
];

const INITIAL_ORDERS: OrderItem[] = [
  { id: "ORD-4821", customer: "Maya Lin", product: "Pro Wireless Headset", channel: "Web Store", amount: 249, status: "Pending", date: "2 mins ago" },
  { id: "ORD-4820", customer: "Liam Carter", product: "Mechanical Keyboard", channel: "Mobile App", amount: 165, status: "Processing", date: "18 mins ago" },
  { id: "ORD-4819", customer: "Sofia Patel", product: "4K Studio Monitor", channel: "Marketplace", amount: 540, status: "Shipped", date: "1 hr ago" },
  { id: "ORD-4818", customer: "Noah Kim", product: "Ergonomic Desk Mat", channel: "Web Store", amount: 48, status: "Delivered", date: "3 hrs ago" },
  { id: "ORD-4817", customer: "Elena Rostova", product: "USB-C Dock Hub", channel: "Wholesale", amount: 387, status: "Shipped", date: "5 hrs ago" },
];

const INITIAL_PRODUCTS: ProductItem[] = [
  { id: "p1", sku: "SKU-101", name: "Pro Wireless Headset", category: "Audio", price: 249, stock: 42, sold: 318 },
  { id: "p2", sku: "SKU-102", name: "4K Studio Monitor", category: "Displays", price: 540, stock: 6, sold: 194 },
  { id: "p3", sku: "SKU-103", name: "Mechanical Keyboard", category: "Peripherals", price: 165, stock: 27, sold: 275 },
  { id: "p4", sku: "SKU-104", name: "USB-C Dock Hub", category: "Accessories", price: 129, stock: 8, sold: 162 },
];

const LIVE_CUSTOMERS = ["Aria Vance", "Lucas Meyer", "Zara Chen", "Owen Brooks", "Nadia K"];

const REVENUE_SERIES: Record<"7D" | "30D" | "90D", { label: string; revenue: number; margin: number; orders: number }[]> = {
  "7D": [
    { label: "Mon", revenue: 4200, margin: 1480, orders: 34 },
    { label: "Tue", revenue: 5100, margin: 1840, orders: 41 },
    { label: "Wed", revenue: 4850, margin: 1710, orders: 39 },
    { label: "Thu", revenue: 6400, margin: 2350, orders: 52 },
    { label: "Fri", revenue: 7900, margin: 2920, orders: 66 },
    { label: "Sat", revenue: 9200, margin: 3410, orders: 74 },
    { label: "Sun", revenue: 8450, margin: 3120, orders: 69 },
  ],
  "30D": [
    { label: "Wk 1", revenue: 28400, margin: 10200, orders: 220 },
    { label: "Wk 2", revenue: 34100, margin: 12600, orders: 268 },
    { label: "Wk 3", revenue: 31900, margin: 11400, orders: 245 },
    { label: "Wk 4", revenue: 42800, margin: 16100, orders: 336 },
  ],
  "90D": [
    { label: "Month 1", revenue: 112000, margin: 40300, orders: 890 },
    { label: "Month 2", revenue: 138500, margin: 51200, orders: 1095 },
    { label: "Month 3", revenue: 164200, margin: 62400, orders: 1290 },
  ],
};

export const EcommerceDashboardPreview: React.FC<EcommerceDashboardPreviewProps> = ({
  config,
  onStyleChange,
  onNotify,
}) => {
  const [activeStyle, setActiveStyle] = useState<EcommerceDashboardStyle>(
    config.dashboardStyle || "operations"
  );
  const [timeframe, setTimeframe] = useState<"7D" | "30D" | "90D">("7D");
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [orderSearch, setOrderSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [channelFilter, setChannelFilter] = useState<string>("All");
  const [liveStream, setLiveStream] = useState(false);
  const [flashSale, setFlashSale] = useState(false);
  const [activeShoppers, setActiveShoppers] = useState(148);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductStock, setNewProductStock] = useState("");

  useEffect(() => {
    if (config.dashboardStyle) {
      setActiveStyle(config.dashboardStyle);
    }
  }, [config.dashboardStyle]);

  // Real-time simulated live order & shopper stream
  useEffect(() => {
    if (!liveStream) return;
    const interval = window.setInterval(() => {
      const randomProd = products[Math.floor(Math.random() * products.length)] || INITIAL_PRODUCTS[0];
      const channels: OrderItem["channel"][] = ["Web Store", "Mobile App", "Marketplace", "Wholesale"];
      const ch = channels[Math.floor(Math.random() * channels.length)];
      const cust = LIVE_CUSTOMERS[Math.floor(Math.random() * LIVE_CUSTOMERS.length)];
      const qty = ch === "Wholesale" ? 3 : 1;

      const incoming: OrderItem = {
        id: `ORD-${Math.floor(4822 + Math.random() * 500)}`,
        customer: cust,
        product: randomProd.name,
        channel: ch,
        amount: randomProd.price * qty,
        status: "Pending",
        date: "Just now",
      };
      setOrders((prev) => [incoming, ...prev.slice(0, 14)]);
      setActiveShoppers((s) => Math.max(90, s + Math.floor(Math.random() * 13) - 5));
    }, 3500);
    return () => window.clearInterval(interval);
  }, [liveStream, products]);

  const accent = ACCENT_STYLES[config.accent] || ACCENT_STYLES.emerald;
  const storeTitle = config.storeName.trim() || "NovaCart";
  const storeCategory = config.category.trim() || "Electronics";
  const chartData = REVENUE_SERIES[timeframe];
  const isLight = activeStyle === "storefront";

  const kpis = useMemo(() => {
    const baseRevenue = chartData.reduce((sum, pt) => sum + pt.revenue, 0);
    const liveOrderBonus = orders.reduce((sum, o) => sum + o.amount, 0);
    const totalRevenue = baseRevenue + liveOrderBonus;
    const totalOrders = chartData.reduce((sum, pt) => sum + pt.orders, 0) + orders.length;
    const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const lowStockCount = products.filter((p) => p.stock <= 10).length;
    const marginPct = flashSale ? "32.4%" : "36.8%";
    const convRate = flashSale ? "4.9%" : "3.6%";

    return {
      totalRevenue,
      totalOrders,
      aov,
      lowStockCount,
      marginPct,
      convRate,
    };
  }, [chartData, orders, products, flashSale]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "All" || order.status === statusFilter;
      const matchesChannel = channelFilter === "All" || order.channel === channelFilter;
      const q = orderSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.customer.toLowerCase().includes(q) ||
        order.product.toLowerCase().includes(q);
      return matchesStatus && matchesChannel && matchesQuery;
    });
  }, [orders, statusFilter, channelFilter, orderSearch]);

  const channelBreakdown = useMemo(() => {
    const map: Record<OrderItem["channel"], { channel: string; revenue: number; orders: number }> = {
      "Web Store": { channel: "Web Store", revenue: 18400, orders: 142 },
      "Mobile App": { channel: "Mobile App", revenue: 14200, orders: 118 },
      Marketplace: { channel: "Marketplace", revenue: 9600, orders: 84 },
      Wholesale: { channel: "Wholesale", revenue: 12900, orders: 29 },
    };
    orders.forEach((o) => {
      map[o.channel].revenue += o.amount;
      map[o.channel].orders += 1;
    });
    return Object.values(map);
  }, [orders]);

  const advanceOrderStatus = (id: string) => {
    const nextMap: Record<OrderItem["status"], OrderItem["status"]> = {
      Pending: "Processing",
      Processing: "Shipped",
      Shipped: "Delivered",
      Delivered: "Delivered",
    };
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status: nextMap[order.status] } : order))
    );
    onNotify?.(`Order ${id} status updated!`, "success");
  };

  const restockProduct = (id: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: p.stock + 15 } : p))
    );
    onNotify?.("Added +15 units to inventory!", "success");
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(newProductPrice);
    const stock = Number(newProductStock);
    if (!newProductName.trim() || !price || price <= 0 || Number.isNaN(stock) || stock < 0) {
      onNotify?.("Enter valid product name, price, and stock.", "error");
      return;
    }
    const created: ProductItem = {
      id: `p-${Date.now()}`,
      sku: `SKU-${Math.floor(200 + Math.random() * 799)}`,
      name: newProductName.trim(),
      category: storeCategory,
      price,
      stock,
      sold: 0,
    };
    setProducts((prev) => [created, ...prev]);
    setNewProductName("");
    setNewProductPrice("");
    setNewProductStock("");
    setShowAddProduct(false);
    onNotify?.(`${created.name} added to catalog!`, "success");
  };

  const handleExportCsv = () => {
    const header = "OrderID,Customer,Product,Channel,Amount,Status,Time\n";
    const rows = orders
      .map((o) => `${o.id},"${o.customer}","${o.product}",${o.channel},${o.amount},${o.status},"${o.date}"`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storeTitle.toLowerCase().replace(/\s+/g, "-")}-orders-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.("Exported orders & revenue CSV report!", "success");
  };

  const categoryChartData = useMemo(() => {
    return products.slice(0, 5).map((p) => ({
      name: p.name.split(" ").slice(0, 2).join(" "),
      revenue: p.price * Math.max(p.sold, 12),
    }));
  }, [products]);

  const statusBadge = (status: OrderItem["status"]) => {
    switch (status) {
      case "Pending":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "Processing":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "Shipped":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
      case "Delivered":
        return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    }
  };

  const cardSurface = isLight
    ? "bg-white border-zinc-200 shadow-sm"
    : "bg-zinc-900/70 border-zinc-800";
  const innerSurface = isLight
    ? "bg-zinc-50 border-zinc-200"
    : "bg-zinc-950 border-zinc-800";
  const headingText = isLight ? "text-zinc-900" : "text-white";
  const mutedText = isLight ? "text-zinc-500" : "text-zinc-400";

  return (
    <div
      className={`min-h-full p-6 pt-16 space-y-6 transition-colors ${
        isLight ? "bg-zinc-50 text-zinc-900" : "bg-zinc-950 text-white"
      }`}
    >
      {/* Style Switcher Bar */}
      <div
        className={`p-2 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {DASHBOARD_STYLE_LABELS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setActiveStyle(st.id);
                onStyleChange?.(st.id);
                onNotify?.(`Switched to ${st.label} dashboard`, "info");
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeStyle === st.id
                  ? `${accent.buttonBg} text-zinc-950`
                  : isLight
                  ? "text-zinc-600 hover:bg-zinc-100"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLiveStream((v) => !v);
              onNotify?.(
                !liveStream ? "Real-time order stream enabled!" : "Live order stream paused.",
                "info"
              );
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
              liveStream
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                : `${innerSurface} ${mutedText}`
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${liveStream ? "animate-pulse" : ""}`} />
            {liveStream ? "Live Stream ON" : "Live Stream OFF"}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${innerSurface} ${headingText}`}
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Header */}
      <div
        className={`flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b ${
          isLight ? "border-zinc-200" : "border-zinc-800"
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl ${accent.buttonBg} text-zinc-950 font-black text-lg flex items-center justify-center shadow-lg`}
          >
            {storeTitle[0].toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className={`text-2xl font-black tracking-tight ${headingText}`}>{storeTitle}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${accent.badgeBg} ${accent.badgeText} border ${accent.borderAccent}`}
              >
                {storeCategory}
              </span>
            </div>
            <p className={`text-xs ${mutedText}`}>
              {activeStyle === "operations"
                ? "Real-Time Operations & Fulfillment Command"
                : activeStyle === "executive"
                ? "Executive Revenue, Net Margin & Cohort Intelligence"
                : activeStyle === "storefront"
                ? "Live Storefront Conversion & Shopper Pulse"
                : "Multi-Channel Retail & Marketplace Matrix"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeStyle === "storefront" && (
            <button
              type="button"
              onClick={() => {
                setFlashSale((f) => !f);
                onNotify?.(!flashSale ? "Flash Sale mode activated!" : "Flash Sale ended.", "info");
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                flashSale
                  ? "bg-amber-500 text-zinc-950 border-amber-400"
                  : "bg-white border-zinc-300 text-zinc-700"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {flashSale ? "Flash Sale LIVE" : "Start Flash Sale"}
            </button>
          )}

          <div className={`flex items-center border rounded-xl p-1 ${innerSurface}`}>
            {(["7D", "30D", "90D"] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  timeframe === tf
                    ? `${accent.buttonBg} text-zinc-950`
                    : `${mutedText} hover:opacity-80`
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAddProduct((prev) => !prev)}
            className={`flex items-center gap-2 px-4 py-2 ${accent.buttonBg} ${accent.buttonHover} text-zinc-950 rounded-xl text-xs font-bold transition-all`}
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Add Product Inline Form */}
      {showAddProduct && (
        <form
          onSubmit={handleAddProduct}
          className={`p-4 border rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-3 items-end ${cardSurface}`}
        >
          <div>
            <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ${mutedText}`}>
              Product Name
            </label>
            <input
              type="text"
              value={newProductName}
              onChange={(e) => setNewProductName(e.target.value)}
              placeholder="e.g. Smart Watch"
              className={`w-full px-3 py-2 border rounded-xl text-xs outline-none ${innerSurface} ${headingText}`}
            />
          </div>
          <div>
            <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ${mutedText}`}>
              Price ({config.currency})
            </label>
            <input
              type="number"
              min="1"
              value={newProductPrice}
              onChange={(e) => setNewProductPrice(e.target.value)}
              placeholder="199"
              className={`w-full px-3 py-2 border rounded-xl text-xs outline-none ${innerSurface} ${headingText}`}
            />
          </div>
          <div>
            <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ${mutedText}`}>
              Initial Stock
            </label>
            <input
              type="number"
              min="0"
              value={newProductStock}
              onChange={(e) => setNewProductStock(e.target.value)}
              placeholder="25"
              className={`w-full px-3 py-2 border rounded-xl text-xs outline-none ${innerSurface} ${headingText}`}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className={`flex-1 py-2 ${accent.buttonBg} text-zinc-950 rounded-xl text-xs font-bold`}
            >
              Save Item
            </button>
            <button
              type="button"
              onClick={() => setShowAddProduct(false)}
              className="px-3 py-2 bg-zinc-800 text-zinc-300 rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Style-Specific KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(activeStyle === "executive"
          ? [
              { label: "Gross GMV", value: `${config.currency}${kpis.totalRevenue.toLocaleString()}`, delta: "+18.4%", icon: DollarSign },
              { label: "Net Margin", value: kpis.marginPct, delta: "+2.1%", icon: TrendingUp },
              { label: "LTV : CAC Ratio", value: "4.6x", delta: "Healthy", icon: Users },
              { label: "Avg. Order Value", value: `${config.currency}${kpis.aov.toLocaleString()}`, delta: "+5.2%", icon: ShoppingBag },
            ]
          : activeStyle === "storefront"
          ? [
              { label: "Active Shoppers", value: activeShoppers.toString(), delta: "Live now", icon: Users },
              { label: "Checkout Conv.", value: kpis.convRate, delta: flashSale ? "+1.3% boost" : "+0.4%", icon: Zap },
              { label: "Store Revenue", value: `${config.currency}${kpis.totalRevenue.toLocaleString()}`, delta: "+14.2%", icon: DollarSign },
              { label: "Total Orders", value: kpis.totalOrders.toLocaleString(), delta: "+9.1%", icon: ShoppingBag },
            ]
          : activeStyle === "omnichannel"
          ? [
              { label: "Omnichannel GMV", value: `${config.currency}${kpis.totalRevenue.toLocaleString()}`, delta: "4 channels", icon: Globe },
              { label: "Blended ROAS", value: "3.9x", delta: "+0.6x", icon: TrendingUp },
              { label: "Total Orders", value: kpis.totalOrders.toLocaleString(), delta: "+11.3%", icon: Layers },
              { label: "Low Stock SKUs", value: `${kpis.lowStockCount} items`, delta: kpis.lowStockCount > 0 ? "Sync needed" : "Synced", icon: Package },
            ]
          : [
              { label: "Total Revenue", value: `${config.currency}${kpis.totalRevenue.toLocaleString()}`, delta: "+14.2%", icon: DollarSign },
              { label: "Total Orders", value: kpis.totalOrders.toLocaleString(), delta: "+8.7%", icon: ShoppingBag },
              { label: "Avg. Order Value", value: `${config.currency}${kpis.aov.toLocaleString()}`, delta: "+4.1%", icon: TrendingUp },
              { label: "Low Stock Alerts", value: `${kpis.lowStockCount} items`, delta: kpis.lowStockCount > 0 ? "Needs restock" : "Healthy", icon: Package },
            ]
        ).map((kpi) => (
          <div key={kpi.label} className={`p-5 border rounded-2xl space-y-3 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${mutedText}`}>{kpi.label}</span>
              <div className={`p-2 rounded-xl ${accent.badgeBg}`}>
                <kpi.icon className={`w-4 h-4 ${accent.badgeText}`} />
              </div>
            </div>
            <div className="flex items-end justify-between">
              <span className={`text-2xl font-black ${headingText}`}>{kpi.value}</span>
              <span className={`text-[10px] font-bold flex items-center gap-0.5 ${accent.badgeText}`}>
                <ArrowUpRight className="w-3 h-3" />
                {kpi.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Style-Specific Secondary Band: Conversion Funnel (Storefront) or Channel Split (Omnichannel) */}
      {activeStyle === "storefront" && (
        <div className={`p-5 border rounded-2xl space-y-3 ${cardSurface}`}>
          <h3 className={`text-sm font-bold ${headingText}`}>Live Checkout Conversion Funnel</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { step: "Store Visits", count: "12,480", pct: 100 },
              { step: "Added to Cart", count: "3,120", pct: 62 },
              { step: "Started Checkout", count: "1,190", pct: 38 },
              { step: "Completed Order", count: kpis.totalOrders.toString(), pct: 24 },
            ].map((stage) => (
              <div key={stage.step} className={`p-3 rounded-xl border ${innerSurface} space-y-2`}>
                <div className={`text-[10px] font-bold uppercase ${mutedText}`}>{stage.step}</div>
                <div className={`text-lg font-black ${headingText}`}>{stage.count}</div>
                <div className="h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className={`h-full ${accent.barColor}`} style={{ width: `${stage.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeStyle === "omnichannel" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {channelBreakdown.map((ch) => (
            <button
              key={ch.channel}
              type="button"
              onClick={() => setChannelFilter(channelFilter === ch.channel ? "All" : ch.channel)}
              className={`p-4 border rounded-2xl text-left transition-all ${cardSurface} ${
                channelFilter === ch.channel ? "ring-2 ring-emerald-500" : ""
              }`}
            >
              <div className={`text-xs font-bold ${mutedText}`}>{ch.channel}</div>
              <div className={`text-xl font-black mt-1 ${headingText}`}>
                {config.currency}
                {ch.revenue.toLocaleString()}
              </div>
              <div className={`text-[10px] font-bold mt-1 ${accent.badgeText}`}>
                {ch.orders} orders • Click to filter
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Charts Row */}
      {config.widgets.analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={`lg:col-span-2 p-5 border rounded-2xl space-y-4 ${cardSurface}`}>
            <div>
              <h3 className={`text-sm font-bold ${headingText}`}>
                {activeStyle === "executive"
                  ? `Gross Revenue vs Net Margin (${timeframe})`
                  : `Revenue Trend (${timeframe})`}
              </h3>
              <p className={`text-xs ${mutedText}`}>
                Real-time merchandise performance across channels
              </p>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="ecomRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accent.primary} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={accent.primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isLight ? "#e4e4e7" : "#27272a"}
                    vertical={false}
                  />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#71717a"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      `${config.currency}${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isLight ? "#ffffff" : "#18181b",
                      borderColor: isLight ? "#e4e4e7" : "#27272a",
                      borderRadius: "12px",
                      color: isLight ? "#18181b" : "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke={accent.primary}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#ecomRevGrad)"
                  />
                  {activeStyle === "executive" && (
                    <Area
                      type="monotone"
                      dataKey="margin"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fillOpacity={0.15}
                      fill="#3b82f6"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`p-5 border rounded-2xl space-y-4 ${cardSurface}`}>
            <div>
              <h3 className={`text-sm font-bold ${headingText}`}>
                {activeStyle === "omnichannel" ? "Channel Revenue Split" : "Revenue by Product"}
              </h3>
              <p className={`text-xs ${mutedText}`}>Live catalog & channel leaders</p>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    activeStyle === "omnichannel"
                      ? channelBreakdown.map((c) => ({ label: c.channel, revenue: c.revenue }))
                      : categoryChartData.map((p) => ({ label: p.name, revenue: p.revenue }))
                  }
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isLight ? "#e4e4e7" : "#27272a"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#71717a"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isLight ? "#ffffff" : "#18181b",
                      borderColor: isLight ? "#e4e4e7" : "#27272a",
                      borderRadius: "12px",
                      color: isLight ? "#18181b" : "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" fill={accent.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Orders & Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {config.widgets.orders && (
          <div className={`lg:col-span-2 p-5 border rounded-2xl space-y-4 ${cardSurface}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className={`text-sm font-bold ${headingText}`}>
                Recent Orders {channelFilter !== "All" ? `(${channelFilter})` : ""}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order or customer..."
                    className={`pl-8 pr-3 py-1.5 border rounded-lg text-xs outline-none ${innerSurface} ${headingText}`}
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`px-2.5 py-1.5 border rounded-lg text-xs outline-none ${innerSurface} ${headingText}`}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr
                    className={`border-b uppercase tracking-wider text-[10px] ${
                      isLight ? "border-zinc-200 text-zinc-500" : "border-zinc-800 text-zinc-500"
                    }`}
                  >
                    <th className="pb-2.5">Order</th>
                    <th className="pb-2.5">Customer</th>
                    <th className="pb-2.5">Channel</th>
                    <th className="pb-2.5">Amount</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isLight ? "divide-zinc-200" : "divide-zinc-800/60"}`}>
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="transition-colors">
                      <td className={`py-3 font-mono font-bold ${headingText}`}>{order.id}</td>
                      <td className={`py-3 font-medium ${headingText}`}>
                        <div>{order.customer}</div>
                        <div className={`text-[10px] ${mutedText}`}>{order.product}</div>
                      </td>
                      <td className={`py-3 ${mutedText}`}>{order.channel}</td>
                      <td className={`py-3 font-bold ${headingText}`}>
                        {config.currency}
                        {order.amount}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge(
                            order.status
                          )}`}
                        >
                          {order.status === "Delivered" ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : order.status === "Shipped" ? (
                            <Truck className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {order.status !== "Delivered" ? (
                          <button
                            onClick={() => advanceOrderStatus(order.id)}
                            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-[10px] font-bold transition-all"
                          >
                            Advance
                          </button>
                        ) : (
                          <span className="text-[10px] text-zinc-500 font-semibold">Completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-zinc-500">
                        No matching orders found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {config.widgets.inventory && (
          <div className={`p-5 border rounded-2xl space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-sm font-bold ${headingText}`}>Inventory Monitor</h3>
              <span className="text-[10px] font-bold text-zinc-500 uppercase">
                {products.length} SKUs
              </span>
            </div>
            <div className="space-y-3">
              {products.map((product) => {
                const isLow = product.stock <= 10;
                return (
                  <div
                    key={product.id}
                    className={`p-3 border rounded-xl flex items-center justify-between gap-2 ${innerSurface}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-bold truncate ${headingText}`}>
                          {product.name}
                        </span>
                        {isLow && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                      </div>
                      <p className={`text-[10px] ${mutedText}`}>
                        {product.sku} • {config.currency}
                        {product.price} •{" "}
                        <span className={isLow ? "text-amber-500 font-bold" : mutedText}>
                          {product.stock} in stock
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={() => restockProduct(product.id)}
                      className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-[10px] font-bold flex items-center gap-1 flex-shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      +15
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Top Selling Products */}
      {config.widgets.topProducts && (
        <div className={`p-5 border rounded-2xl space-y-4 ${cardSurface}`}>
          <h3 className={`text-sm font-bold ${headingText}`}>Top Selling Products</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {products.slice(0, 4).map((product) => {
              const pct = Math.min(100, Math.round((product.sold / 350) * 100));
              return (
                <div key={product.id} className={`p-4 border rounded-xl space-y-2 ${innerSurface}`}>
                  <div className="flex justify-between items-start gap-2">
                    <span className={`text-xs font-bold truncate ${headingText}`}>{product.name}</span>
                    <span className={`text-xs font-bold ${accent.badgeText}`}>
                      {config.currency}
                      {product.price}
                    </span>
                  </div>
                  <div className={`text-[10px] ${mutedText}`}>{product.sold} units sold</div>
                  <div className="h-1.5 bg-zinc-800/30 rounded-full overflow-hidden">
                    <div className={`h-full ${accent.barColor} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
