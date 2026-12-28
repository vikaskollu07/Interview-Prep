import React, { useState, useEffect, createContext, useContext } from "react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { Dashboard } from "./pages/Dashboard";
import { Analytics } from "./pages/Analytics";
import { Courses } from "./pages/Courses";
import { CodingPractice } from "./pages/CodingPractice";
import { MockInterview } from "./pages/MockInterview";
import { DoubtSolver } from "./pages/DoubtSolver";
import { JobMarket } from "./pages/JobMarket";
import { ProjectBuilder } from "./pages/ProjectBuilder";
import { AnimatePresence, motion } from "motion/react";
import { auth, googleProvider, FirebaseUser } from "./firebase";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { LogIn, Sparkles, Loader2 } from "lucide-react";
import { ThreeDBackground } from "./components/ThreeDBackground";

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

interface NavigationContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);
const NavigationContext = createContext<NavigationContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within a FirebaseProvider");
  return context;
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) throw new Error("useNavigation must be used within a NavigationProvider");
  return context;
};

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "analytics":
        return <Analytics />;
      case "courses":
        return <Courses />;
      case "practice":
        return <CodingPractice />;
      case "mock-interview":
        return <MockInterview />;
      case "projects":
        return <ProjectBuilder />;
      case "doubt-solver":
        return <DoubtSolver />;
      case "job-insights":
        return <JobMarket />;
      default:
        return <Dashboard />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center space-y-6 relative overflow-hidden">
        <ThreeDBackground />
        <div className="relative">
          <div className="w-24 h-24 border-4 border-emerald-500/10 border-t-emerald-500 rounded-full animate-spin shadow-[0_0_40px_rgba(16,185,129,0.2)]" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-emerald-500 animate-pulse" />
          </div>
        </div>
        <div className="text-center space-y-2 relative z-10">
          <h2 className="text-2xl font-bold text-white tracking-tight animate-pulse">Initializing PrepAI</h2>
          <p className="text-zinc-500 text-sm">Preparing your personalized learning environment...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-zinc-900/50 border border-zinc-800 p-12 rounded-[40px] text-center space-y-8 relative z-10 backdrop-blur-xl"
        >
          <div className="w-20 h-20 bg-emerald-500 rounded-3xl mx-auto flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.3)]">
            <Sparkles className="w-10 h-10 text-zinc-950" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-white tracking-tight">PrepAI</h1>
            <p className="text-zinc-500 mt-2">Your AI-powered technical interview mentor.</p>
          </div>
          <button 
            onClick={login}
            className="w-full py-4 bg-white text-zinc-950 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-zinc-200 transition-all shadow-xl"
          >
            <LogIn className="w-5 h-5" />
            Sign in with Google
          </button>
          <p className="text-xs text-zinc-600">By signing in, you agree to our Terms of Service.</p>
        </motion.div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      <NavigationContext.Provider value={{ activeTab, setActiveTab }}>
        <div className="min-h-screen bg-zinc-950 text-zinc-200 font-sans selection:bg-emerald-500/30 selection:text-emerald-400 relative">
          <ThreeDBackground />
          <div className="relative z-10 flex flex-col min-h-screen">
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
            <div className="flex flex-col min-h-screen">
              <Header />
              <main className="flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    {renderContent()}
                  </motion.div>
                </AnimatePresence>
              </main>
            </div>
          </div>
          
          {/* Background Glows */}
          <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-0 overflow-hidden">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
            <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-500/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
            <div className="absolute bottom-[20%] left-[10%] w-[30%] h-[30%] bg-amber-500/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '3s' }} />
          </div>
        </div>
      </NavigationContext.Provider>
    </AuthContext.Provider>
  );
}
