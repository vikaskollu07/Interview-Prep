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
  BookOpen,
  Layout
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from "recharts";

import { useAuth, useNavigation } from "../App";
import { COURSES, PROJECT_TEMPLATES } from "../constants";
import { ThreeDBackground } from "../components/ThreeDBackground";
import { ThreeDStatCard } from "../components/ThreeDStatCard";
import { Canvas } from "@react-three/fiber";
import { Float, Sphere, MeshDistortMaterial, OrbitControls, Text } from "@react-three/drei";

const SkillSphere = () => {
  return (
    <div className="h-[300px] w-full relative group">
      <Canvas camera={{ position: [0, 0, 4] }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} />
        <Float speed={4} rotationIntensity={1} floatIntensity={2}>
          <Sphere args={[1, 64, 64]} scale={1.5}>
            <MeshDistortMaterial
              color="#8b5cf6"
              speed={5}
              distort={0.4}
              roughness={0}
              metalness={1}
              emissive="#8b5cf6"
              emissiveIntensity={0.2}
            />
          </Sphere>
        </Float>
        <Float speed={2} rotationIntensity={2} floatIntensity={1}>
          <Text
            position={[0, 0, 1.6]}
            fontSize={0.4}
            color="white"
            font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
          >
            MASTER
          </Text>
        </Float>
        <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={4} />
      </Canvas>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <motion.h4 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-5xl font-black text-white drop-shadow-[0_0_20px_rgba(139,92,246,0.5)]"
        >
          85%
        </motion.h4>
        <p className="text-purple-400 font-black uppercase tracking-[0.2em] text-[10px] mt-2">Skill Mastery</p>
      </div>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { setActiveTab } = useNavigation();
  const [stats, setStats] = useState({
    progress: 0,
    practiceHours: 0,
    interviews: 0,
    skillPoints: 0
  });
  const [performanceData, setPerformanceData] = useState<any[]>([]);
  const [skillData, setSkillData] = useState<any[]>([]);
  const [userProgress, setUserProgress] = useState<Record<string, any>>({});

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

        const progressMap: Record<string, any> = {};
        progressRows.forEach((item: any) => {
          if (item.courseId) progressMap[item.courseId] = item;
        });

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

        if ("setUserProgress" in {setUserProgress}) {
          setUserProgress(progressMap);
        }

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
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Welcome back, {user?.displayName?.split(' ')[0] || 'Learner'}! 👋</h2>
          <p className="text-zinc-500 mt-1">You're in the top 5% of learners this week. Keep it up!</p>
        </div>
        <button 
          onClick={() => setActiveTab("analytics")}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-xl hover:bg-zinc-800 transition-all font-medium"
        >
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          View Detailed Analytics
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Course Progress", value: `${stats.progress}%`, icon: CheckCircle2, color: "#10b981", bg: "bg-emerald-500/10" },
          { label: "Practice Hours", value: "124h", icon: Clock, color: "#3b82f6", bg: "bg-blue-500/10" },
          { label: "Mock Interviews", value: stats.interviews.toString(), icon: Zap, color: "#f59e0b", bg: "bg-amber-500/10" },
          { label: "Skill Points", value: stats.skillPoints.toLocaleString(), icon: Award, color: "#a855f7", bg: "bg-purple-500/10" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-zinc-900/30 border border-zinc-800 rounded-3xl overflow-hidden hover:border-zinc-700 transition-all group"
          >
            <ThreeDStatCard 
              label={stat.label}
              value={stat.value}
              color={stat.color}
              icon={stat.icon}
            />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Courses */}
        <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-blue-400" />
              Active Courses
            </h3>
            <button 
              onClick={() => setActiveTab("courses")}
              className="text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-all"
            >
              View All
            </button>
          </div>
          
          <div className="space-y-4">
            {COURSES.filter(c => userProgress[c.id]).length > 0 ? (
              COURSES.filter(c => userProgress[c.id]).map((course) => {
                const progress = userProgress[course.id];
                const progressPercent = Math.round((progress.completedModules.length / (course as any).roadmap.length) * 100);
                return (
                  <div key={course.id} className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-3 group hover:border-zinc-700 transition-all">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-white group-hover:text-emerald-400 transition-all">{course.title}</h4>
                      <span className="text-xs text-emerald-400 font-bold">{progressPercent}%</span>
                    </div>
                    <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${progressPercent}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-zinc-900 rounded-full flex items-center justify-center mx-auto border border-zinc-800">
                  <BookOpen className="w-6 h-6 text-zinc-700" />
                </div>
                <p className="text-zinc-500 text-sm">No active courses. Start learning today!</p>
                <button 
                  onClick={() => setActiveTab("courses")}
                  className="px-4 py-2 bg-emerald-500 text-zinc-950 text-xs font-bold rounded-xl hover:bg-emerald-400 transition-all"
                >
                  Explore Courses
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Active Projects */}
        <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <Layout className="w-6 h-6 text-purple-400" />
              Active Projects
            </h3>
            <button 
              onClick={() => setActiveTab("projects")}
              className="text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-all"
            >
              View All
            </button>
          </div>

          <div className="space-y-4">
            {PROJECT_TEMPLATES.slice(0, 2).map((project) => (
              <div 
                key={project.id} 
                onClick={() => setActiveTab("projects")}
                className="p-4 bg-zinc-950 border border-zinc-800 rounded-2xl flex items-center justify-between group hover:border-zinc-700 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center border border-zinc-800">
                    <Layout className="w-5 h-5 text-zinc-500" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white group-hover:text-emerald-400 transition-all">{project.title}</h4>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{project.difficulty}</p>
                  </div>
                </div>
                <button className="p-2 bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-all">
                  <ArrowUpRight className="w-4 h-4 text-zinc-400" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 p-8 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <BarChart3 className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Learning Velocity</h3>
            </div>
            <select className="bg-zinc-800 border-none text-xs text-zinc-300 rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-emerald-500">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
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
                <XAxis 
                  dataKey="name" 
                  stroke="#71717a" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="#71717a" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#18181b", 
                    borderColor: "#27272a", 
                    borderRadius: "12px",
                    color: "#fff"
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorScore)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-3xl space-y-6 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-emerald-500/5 blur-3xl rounded-full" />
          <div className="relative z-10 w-full">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Target className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Skill Proficiency</h3>
            </div>

            <SkillSphere />

            <div className="space-y-4 mt-6">
              {skillData.slice(0, 3).map((skill) => (
                <div key={skill.name} className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400 font-medium">{skill.name}</span>
                    <span className="text-white font-bold">{skill.value}%</span>
                  </div>
                  <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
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
          </div>
        </div>
      </div>
    </div>
  );
};
