import React from "react";
import { motion } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { NAV_ITEMS } from "../constants";
import { LucideIcon } from "lucide-react";

import { useAuth } from "../App";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { user } = useAuth();

  return (
    <div className="w-64 h-screen bg-zinc-950 border-r border-zinc-800 flex flex-col p-4 fixed left-0 top-0 z-50">
      <div className="flex items-center gap-3 px-4 py-6 mb-8">
        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
          <span className="text-zinc-950 font-bold text-xl">P</span>
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight">PrepAI</h1>
      </div>

      <nav className="flex-1 space-y-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <motion.button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              whileHover={{ 
                scale: 1.05, 
                rotateX: 10, 
                rotateY: 10, 
                z: 20,
                boxShadow: "0 20px 40px rgba(0,0,0,0.4)"
              }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative preserve-3d",
                isActive 
                  ? "bg-zinc-900 text-white shadow-[0_0_30px_rgba(16,185,129,0.1)]" 
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              )}
              style={{
                color: isActive ? (item as any).color : undefined,
                transformStyle: "preserve-3d"
              }}
            >
              <motion.div
                style={{ transform: "translateZ(20px)" }}
                className="flex items-center gap-3 w-full"
              >
                <Icon 
                  className={cn("w-5 h-5 transition-colors")} 
                  style={{ color: isActive ? (item as any).color : undefined }}
                />
                <span className="font-bold text-sm tracking-tight">{item.label}</span>
              </motion.div>
              
              {isActive && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute left-0 w-1 h-6 rounded-r-full"
                  style={{ backgroundColor: (item as any).color }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </motion.button>
          );
        })}
      </nav>

      <div className="mt-auto p-4 bg-zinc-900/50 rounded-2xl border border-zinc-800/50">
        <div className="flex items-center gap-3 mb-3">
          {user?.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || ""} className="w-10 h-10 rounded-full border border-zinc-700" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-zinc-950 font-bold">
              {user?.displayName?.charAt(0) || "U"}
            </div>
          )}
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">{user?.displayName || "User"}</p>
            <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
          <div className="bg-emerald-500 h-full w-[65%]" />
        </div>
        <p className="text-[10px] text-zinc-500 mt-2 text-center uppercase tracking-wider font-semibold">65% Course Completed</p>
      </div>
    </div>
  );
};
