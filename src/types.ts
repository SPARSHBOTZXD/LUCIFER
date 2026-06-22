/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Assistant {
  id: string;
  name: string;
  title: string;
  description: string;
  category: string;
  iconName: string;
  colorAccent: string; // Tailwind color class, e.g. "bg-emerald-500" or "text-emerald-500"
  gradientAccent: string; // Tailwind gradient, e.g., "from-emerald-500 to-teal-600"
  bgColor: string; // Tailwind soft background color, e.g., "bg-emerald-50/40 dark:bg-emerald-950/10"
  borderColor: string; // e.g. "border-emerald-100 dark:border-emerald-900/30"
  greeting: string;
  samplePrompts: string[];
  systemInstruction: string;
  helpsWho: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  assistantId: string;
  title: string;
  messages: Message[];
  updatedAt: string;
}

export interface UserStats {
  totalMessages: number;
  streakDays: number;
  lastActiveDate: string;
  chatsCreated: number;
}

export interface UserProfile {
  name: string;
  customContext: string;
}
