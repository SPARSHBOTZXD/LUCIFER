/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { HelpCircle, Star, Sparkles, ShieldCheck, HelpCircle as Info } from 'lucide-react';
import { Assistant } from '../types';
import * as LucideIcons from 'lucide-react';

interface AssistantInfoProps {
  assistant: Assistant;
}

export default function AssistantInfo({ assistant }: AssistantInfoProps) {
  // Dynamically resolve the icon
  const getIcon = (name: string) => {
    const IconComponent = (LucideIcons as any)[name];
    if (IconComponent) {
      return <IconComponent className="h-5 w-5" />;
    }
    return <HelpCircle className="h-5 w-5" />;
  };

  return (
    <div id={`assistant-info-${assistant.id}`} className="rounded-2xl border border-slate-100 bg-slate-50/30 p-5 dark:border-slate-800 dark:bg-slate-950/20 shadow-sm space-y-4 font-sans">
      <div className="flex items-center gap-2.5">
        <div className={`p-2.5 rounded-xl ${assistant.colorAccent} shadow-sm`}>
          {getIcon(assistant.iconName)}
        </div>
        <div>
          <h4 className="font-sans font-bold text-sm text-slate-800 dark:text-slate-150">
            About {assistant.name}
          </h4>
          <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium font-sans">
            Specialist • {assistant.category}
          </p>
        </div>
      </div>

      <div className="space-y-3.5 text-xs text-slate-650 dark:text-slate-400">
        <div className="flex gap-2.5 items-start">
          <Star className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-slate-800 dark:text-slate-200 mb-0.5">Primary Expertise</strong>
            {assistant.description}
          </div>
        </div>

        <div className="flex gap-2.5 items-start">
          <Sparkles className="h-4 w-4 text-purple-500 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-slate-800 dark:text-slate-200 mb-0.5">Ideal For</strong>
            {assistant.helpsWho}
          </div>
        </div>

        <div className="flex gap-2.5 items-start font-sans">
          <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-slate-800 dark:text-slate-200 mb-0.5">Core Safety Guideline</strong>
            Structured to be supportive, educational, clear, and focused on helping you think critically and grow.
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
        <div className="bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800/60 rounded-xl p-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Active Prompt System
          </span>
          <p className="text-[10.5px] italic text-slate-500 leading-relaxed dark:text-slate-400 font-serif">
            "Running with adaptive user context personalization. Focuses on actionable guidelines, analogies, step-by-step reasoning, and supportive follow-up queries."
          </p>
        </div>
      </div>
    </div>
  );
}
