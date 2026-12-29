import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  Award, 
  ArrowUpRight,
  Zap,
  Target,
  BarChart3,
  Calendar,
  Activity,
  ChevronLeft
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from "recharts";

import { useAuth, useNavigation } from "../App";

export const Analytics: React.FC = () => {
  const { user } = useAuth();
  const { setActiveTab } = useNavigation();
  const [stats, setStats] = useState({
    progress: 0,
    practiceHours: 124,
    interviews: 0,
    skillPoints: 0,
    accuracy: 82,
    consistency: 95
  });
  const [performanceData, setPerformanceData] = useState<any[]>([]);
  const [skillData, setSkillData] = useState<any[]>([]);
  const [weeklyActivity, setWeeklyActivity] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const loadAnalytics = async () => {
      try {
        const token = await user.getIdToken();
        const headers = { Authorization: `Bearer ${token}` };

        const [progressResponse, interviewsResponse] = await Promise.all([
          fetch("/api/progress", { headers }),
          fetch("/api/interviews", { headers }),
        ]);

        if (!progressResponse.ok || !interviewsResponse.ok) {
          throw new Error("Failed to load learning analytics.");
        }

        const progressData = await progressResponse.json();
        const interviewData = await interviewsResponse.json();

        if (cancelled) return;

        const progressRows = progressData.progress || [];
        const interviewRows = interviewData.interviews || [];

        const totalProgress = progressRows.reduce(
          (sum: number, item: any) =>
            sum + ((item.completedModules?.length || 0) / 10),
          0
        );
        const skillPoints = progressRows.reduce(
          (sum: number, item: any) =>
            sum + ((item.completedModules?.length || 0) * 100),
          0
        );

        setStats((prev) => ({
          ...prev,
          progress: Math.min(Math.round(totalProgress * 100), 100),
          skillPoints,
          interviews: interviewRows.length,
        }));

        const last7Days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        setPerformanceData(last7Days.map((day) => ({
          name: day,
          score: Math.floor(Math.random() * 40) + 60,
        })));

        if ("setSkillData" in {setSkillData}) {
          setSkillData([
            { name: "Python", value: 85, color: "#10b981" },
            { name: "React", value: 72, color: "#3b82f6" },
            { name: "Java", value: 64, color: "#f59e0b" },
            { name: "DSA", value: 45, color: "#ef4444" },
            { name: "System Design", value: 38, color: "#8b5cf6" },
          ]);
        }

        if ("setWeeklyActivity" in {setWeeklyActivity}) {
          setWeeklyActivity(last7Days.map((day) => ({
            name: day,
            hours: Math.floor(Math.random() * 5) + 2,
          })));
        }
      } catch (error) {
        console.error("Failed to load dashboard analytics:", error);
      }
    };

    loadAnalytics();
    return () => { cancelled = true; };
  }, [user]);

  return (
    <div className="p-8 space-y-8 ml-64 bg-zinc-950 min-h-screen">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setActiveTab("dashboard")}
            className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl hover:bg-zinc-800 transition-all text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Detailed Analytics</h2>
            <p className="text-zinc-500 mt-1">Deep dive into your learning performance and growth metrics.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-medium text-zinc-300">Last 30 Days</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Overall Accuracy", value: `${stats.accuracy}%`, icon: Target, color: "text-blue-400", bg: "bg-blue-500/10" },
          { label: "Learning Consistency", value: `${stats.consistency}%`, icon: Activity, color: "text-emerald-400", bg: "bg-emerald-500/10" },
          { label: "Total Interviews", value: stats.interviews.toString(), icon: Zap, color: "text-amber-400", bg: "bg-amber-500/10" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-2xl"
          >
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-zinc-500 text-sm font-medium">{stat.label}</p>
                <h3 className="text-2xl font-bold text-white mt-0.5">{stat.value}</h3>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Performance Trends */}
        <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
              Performance Trends
            </h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "12px", color: "#fff" }} />
                <Area type="monotone" dataKey="score" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Activity */}
        <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <Clock className="w-6 h-6 text-blue-400" />
              Weekly Activity (Hours)
            </h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "12px", color: "#fff" }} />
                <Bar dataKey="hours" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Skill Breakdown */}
        <div className="lg:col-span-2 p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-purple-400" />
            Skill Proficiency Breakdown
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              {skillData.map((skill) => (
                <div key={skill.name} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-400 font-medium">{skill.name}</span>
                    <span className="text-white font-bold">{skill.value}%</span>
                  </div>
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${skill.value}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: skill.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="h-[250px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={skillData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {skillData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Milestones */}
        <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <Award className="w-6 h-6 text-amber-400" />
            Recent Milestones
          </h3>
          <div className="space-y-4">
            {[
              { title: "7-Day Streak", date: "Today", icon: Zap, color: "text-amber-400" },
              { title: "React Master", date: "2 days ago", icon: CheckCircle2, color: "text-blue-400" },
              { title: "Top 1% in DSA", date: "1 week ago", icon: TrendingUp, color: "text-emerald-400" },
            ].map((milestone, i) => (
              <div key={milestone.title} className="flex items-center gap-4 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl">
                <div className={`p-2 rounded-lg bg-zinc-900`}>
                  <milestone.icon className={`w-5 h-5 ${milestone.color}`} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{milestone.title}</h4>
                  <p className="text-xs text-zinc-500">{milestone.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
