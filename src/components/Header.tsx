import React from "react";
import { Bell, Search, Settings, LogOut } from "lucide-react";
import { useAuth } from "../App";

export const Header: React.FC = () => {
  const { logout } = useAuth();

  return (
    <header className="h-16 border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-xl flex items-center justify-between px-8 sticky top-0 z-40 ml-64">
      <div className="flex items-center gap-4 bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-2 w-96 group focus-within:border-emerald-500/50 transition-all">
        <Search className="w-4 h-4 text-zinc-500 group-focus-within:text-emerald-400" />
        <input 
          type="text" 
          placeholder="Search courses, topics, or questions..." 
          className="bg-transparent border-none outline-none text-sm text-zinc-200 w-full placeholder:text-zinc-600"
        />
        <kbd className="text-[10px] bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-700 font-mono">⌘K</kbd>
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-all relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full border-2 border-zinc-950" />
        </button>
        <button className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-all">
          <Settings className="w-5 h-5" />
        </button>
        <div className="h-8 w-[1px] bg-zinc-800 mx-2" />
        <button 
          onClick={logout}
          className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-lg font-semibold text-sm hover:bg-zinc-800 hover:text-red-400 transition-all"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </header>
  );
};
