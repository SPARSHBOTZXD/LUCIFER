/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { ASSISTANTS } from '../data';
import { Assistant, ChatThread, UserProfile, UserStats } from '../types';
import {
  GraduationCap,
  Briefcase,
  Code2,
  Sparkles,
  PenTool,
  Plus,
  Trash2,
  Settings,
  Flame,
  MessageSquare,
  HelpCircle,
  FolderLock,
  Compass,
  Layers
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';

interface SidebarProps {
  selectedAssistant: Assistant;
  onSelectAssistant: (assistant: Assistant) => void;
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onCreateThread: (assistantId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onOpenProfile: () => void;
  profile: UserProfile;
  stats: UserStats;
}

export default function Sidebar({
  selectedAssistant,
  onSelectAssistant,
  threads,
  activeThreadId,
  onSelectThread,
  onCreateThread,
  onDeleteThread,
  onOpenProfile,
  profile,
  stats,
}: SidebarProps) {
  
  // Resolve icon dynamically
  const getIcon = (name: string, className: string = "h-4 w-4") => {
    const IconComponent = (LucideIcons as any)[name];
    if (IconComponent) {
      return <IconComponent className={className} />;
    }
    return <HelpCircle className={className} />;
  };

  // Filter threads for the selected assistant
  const filteredThreads = threads.filter(t => t.assistantId === selectedAssistant.id);

  return (
    <div id="app-sidebar-root" className="flex h-full w-full flex-col bg-slate-50 text-slate-600 border-r border-slate-100 font-sans">
      {/* Brand Header */}
      <div className="flex items-center gap-2.5 px-6 py-5 border-b border-slate-100">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 shadow-md shadow-blue-200">
          <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
        </div>
        <div>
          <h1 className="font-sans font-bold text-sm text-slate-900 tracking-tight leading-tight">Lumina AI</h1>
          <p className="text-[10px] text-slate-450 font-medium leading-none mt-0.5">Support & Well-being Hub</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6 scrollbar-thin">
        {/* Assistants switch grid */}
        <div>
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold pl-1.5 block mb-3">
            Your Coaching Network
          </span>
          <div className="space-y-1">
            {ASSISTANTS.map((assistant) => {
              const isSelected = assistant.id === selectedAssistant.id;
              return (
                <button
                  key={assistant.id}
                  onClick={() => onSelectAssistant(assistant)}
                  className={`relative flex w-full items-center justify-between rounded-xl p-2.5 text-left text-xs font-semibold font-sans transition-all duration-200 group active:scale-[0.98] ${
                    isSelected
                      ? 'bg-white border border-slate-200 shadow-sm text-slate-800'
                      : 'hover:bg-slate-100/50 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 z-10 w-full min-w-0">
                    <div className={`p-1.5 rounded-lg transition-transform duration-200 group-hover:scale-105 shrink-0 ${
                      isSelected ? 'bg-blue-50 text-blue-600 border border-blue-100/30' : 'bg-slate-200/50 text-slate-500'
                    }`}>
                      {getIcon(assistant.iconName, "h-3.5 w-3.5")}
                    </div>
                    <div className="truncate">
                      <div className="text-slate-800 font-sans text-xs font-semibold flex items-center gap-1.5">
                        {assistant.name}
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal truncate mt-0.5">{assistant.title}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic chat threads created for current active coach */}
        <div>
          <div className="flex items-center justify-between pl-1.5 pr-0.5 mb-3">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold block">
              Recent Sessions
            </span>
            <button
              onClick={() => onCreateThread(selectedAssistant.id)}
              className="flex items-center gap-1 rounded-md bg-slate-900 text-white hover:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold tracking-wide transition-colors"
            >
              <Plus className="h-3 w-3" /> New
            </button>
          </div>

          <div className="space-y-1.5">
            {filteredThreads.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200/80 p-4 text-center text-slate-450 font-sans text-[11px]">
                No sessions yet. Click "New" to start a chat with {selectedAssistant.name}.
              </div>
            ) : (
              filteredThreads.map((thread) => {
                const isActive = thread.id === activeThreadId;
                return (
                  <div
                    key={thread.id}
                    className={`group relative flex items-center justify-between rounded-xl px-3.5 py-3 text-left font-sans transition-all duration-150 ${
                      isActive
                        ? 'bg-white border border-slate-200 shadow-sm text-slate-800 font-semibold'
                        : 'hover:bg-slate-100/70 text-slate-500'
                    }`}
                  >
                    <button
                      onClick={() => onSelectThread(thread.id)}
                      className="flex-1 text-left text-xs truncate mr-2 font-sans"
                    >
                      {thread.title}
                    </button>
                    
                    {/* Delete action */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteThread(thread.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 rounded hover:bg-slate-100 transition-all duration-150"
                      title="Delete thread"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Habits / Gamified Coach Progress */}
        <div className="rounded-xl bg-white border border-slate-200/80 p-4 shadow-sm space-y-3.5 font-sans">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-blue-600" />
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Productivity Streak
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
              <div className="flex items-center gap-1 text-orange-500 mb-0.5">
                <Flame className="h-4 w-4 animate-pulse" />
                <span className="text-sm font-sans font-bold text-slate-800">{stats.streakDays}</span>
              </div>
              <span className="text-[10px] text-slate-450 font-sans block leading-tight font-medium">Daily Streak</span>
            </div>

            <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
              <div className="flex items-center gap-1 text-blue-600 mb-0.5">
                <MessageSquare className="h-4 w-4" />
                <span className="text-sm font-sans font-bold text-slate-800">{stats.totalMessages}</span>
              </div>
              <span className="text-[10px] text-slate-450 font-sans block leading-tight font-medium">Total Chats</span>
            </div>
          </div>
        </div>
      </div>

      {/* User settings status rail footer */}
      <div className="bg-slate-50 border-t border-slate-100 p-4.5 mt-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 max-w-[70%]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 font-bold text-sm">
              {profile.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="truncate">
              <p className="text-sm font-semibold text-slate-800 truncate font-sans">{profile.name}</p>
              <p className="text-[10px] text-slate-400 truncate leading-tight font-sans mt-0.5">
                {profile.customContext ? "Goal Mode Active" : "Visitor Profile"}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenProfile}
            title="Configure Personalization"
            className="rounded-lg p-2 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all border border-slate-200 shadow-sm group active:scale-95"
          >
            <Settings className="h-4 w-4 group-hover:rotate-45 transition-transform duration-200" />
          </button>
        </div>
      </div>
    </div>
  );
}
