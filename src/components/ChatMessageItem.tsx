/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Copy, Check, Volume2, VolumeX, ThumbsUp, ThumbsDown, HelpCircle } from 'lucide-react';
import { Message, Assistant } from '../types';
import * as LucideIcons from 'lucide-react';

interface ChatMessageItemProps {
  message: Message;
  assistant: Assistant;
  key?: any;
}

export default function ChatMessageItem({ message, assistant }: ChatMessageItemProps) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [feedback, setFeedback] = useState<'liked' | 'disliked' | null>(null);
  const [userInitials, setUserInitials] = useState('JD');

  // Load user profile name from local storage for initials avatar
  useEffect(() => {
    const saved = localStorage.getItem('ai_hub_profile');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.name) {
          const names = parsed.name.trim().split(/\s+/);
          const initials = names.map((n: string) => n.charAt(0)).join('').slice(0, 2).toUpperCase();
          setUserInitials(initials || 'JD');
        }
      } catch (e) {
        // Fallback
      }
    }
  }, []);

  // Check if speech synthesis is currently reading this message
  useEffect(() => {
    const handleSilence = () => {
      setIsSpeaking(false);
    };

    // Listeners for window.speechSynthesis
    window.speechSynthesis?.addEventListener('end', handleSilence);
    return () => {
      window.speechSynthesis?.removeEventListener('end', handleSilence);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleSpeak = () => {
    if (!window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      window.speechSynthesis.cancel(); // cancel any active speech first
      const cleanText = message.content
        .replace(/```[\s\S]*?```/g, '[code block omitted]') // Skip speaking raw programming code blocks
        .replace(/[*#`_-]/g, ''); // strip markdown flags
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };
      
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Keep track of speaking cleanup on unmount
  useEffect(() => {
    return () => {
      if (isSpeaking) {
        window.speechSynthesis?.cancel();
      }
    };
  }, [isSpeaking]);

  // Resolves assistant icon
  const getAssistantIcon = () => {
    const IconComponent = (LucideIcons as any)[assistant.iconName];
    if (IconComponent) {
      return <IconComponent className="h-4 w-4" />;
    }
    return <HelpCircle className="h-4 w-4" />;
  };

  // High-performance clean custom markdown text parser
  const renderFormattedContent = (text: string) => {
    const parts = text.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      // Check if it's a code block
      if (part.startsWith('```') && part.endsWith('```')) {
        const match = part.match(/```(\w*)\n([\s\S]*?)```/);
        const lang = match ? match[1] : 'code';
        const codeContent = match ? match[2] : part.slice(3, -3);

        return (
          <div key={`code-${index}`} className="my-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 shadow-inner">
            <div className="flex items-center justify-between bg-slate-900 px-4 py-2 font-mono text-[10px] text-slate-400">
              <span className="uppercase font-semibold tracking-wider">{lang || 'source'}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(codeContent.trim());
                  // Give a transient alert inside the button
                }}
                className="flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <pre className="overflow-x-auto p-4 text-xs text-slate-150 font-mono leading-relaxed max-w-full">
              <code>{codeContent.trim()}</code>
            </pre>
          </div>
        );
      }

      // Format simple markdown (bold, lists, etc.)
      const lines = part.split('\n');
      return lines.map((line, lineIdx) => {
        let content: React.ReactNode = line;

        // Header parsing
        if (line.startsWith('### ')) {
          return (
            <h5 key={`h5-${lineIdx}`} className="font-sans font-bold text-sm text-slate-850 dark:text-slate-150 mt-3 mb-1.5 flex items-center gap-1">
              {line.replace('### ', '')}
            </h5>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h4 key={`h4-${lineIdx}`} className="font-sans font-bold text-base text-slate-905 dark:text-slate-50 mt-4 [margin-bottom:_0.5rem] flex items-center gap-1.5">
              {line.replace('## ', '')}
            </h4>
          );
        }

        // Checklist/Bullet representation
        const isBullet = line.startsWith('- ') || line.startsWith('* ');
        if (isBullet) {
          content = line.slice(2);
        }

        // Inline Code parsing (e.g. `const temp`)
        const parsedInlineCode = String(content).split(/`([^`]+)`/g);
        if (parsedInlineCode.length > 1) {
          content = parsedInlineCode.map((subPart, subIdx) => {
            if (subIdx % 2 !== 0) {
              return (
                <code key={`inline-${subIdx}`} className="mx-1 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-rose-600 dark:text-rose-400 border border-slate-200/50 dark:border-slate-700/50">
                  {subPart}
                </code>
              );
            }
            return subPart;
          });
        }

        // Bold formatting (e.g. **bold**)
        const parseBold = (node: React.ReactNode): React.ReactNode => {
          if (typeof node !== 'string') return node;
          const boldParts = node.split(/\*\*([^*]+)\*\*/g);
          if (boldParts.length > 1) {
            return boldParts.map((bPart, bIdx) => {
              if (bIdx % 2 !== 0) {
                return <strong key={`b-${bIdx}`} className="font-bold text-slate-900 dark:text-white">{bPart}</strong>;
              }
              return bPart;
            });
          }
          return node;
        };

        if (Array.isArray(content)) {
          content = content.map((c) => (typeof c === 'string' ? parseBold(c) : c));
        } else {
          content = parseBold(content);
        }

        if (isBullet) {
          return (
            <li key={`bullet-${lineIdx}`} className="ml-5 list-disc text-sm text-slate-650 dark:text-slate-300 leading-relaxed my-1 font-sans">
              {content}
            </li>
          );
        }

        if (line.trim() === '') {
          return <div key={`empty-${lineIdx}`} className="h-2" />;
        }

        return (
          <p key={`p-${lineIdx}`} className="text-sm text-slate-650 dark:text-slate-300 leading-relaxed my-1 font-sans">
            {content}
          </p>
        );
      });
    });
  };

  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      id={`message-${message.id}`}
      className={`flex w-full gap-4 py-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {/* Assistant Avatar (model only) */}
      {!isUser && (
        <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0 font-bold text-xs">
          {assistant.name.charAt(0).toUpperCase()}
        </div>
      )}

      {/* Message Bubble Container */}
      <div className={`group max-w-[85%] md:max-w-[75%] p-5 rounded-2xl shadow-sm border ${
        isUser
          ? 'bg-slate-100 border-transparent text-slate-800 rounded-tr-none shadow-none'
          : 'bg-white border-slate-100 text-slate-705 rounded-tl-none shadow-sm'
      }`}>
        {/* Header Metadata (if not user, shows assistant name & timestamp) */}
        {!isUser && (
          <div className="mb-2 flex items-center justify-between">
            <span className="font-sans font-bold text-xs text-slate-800 flex items-center gap-1.5">
              {assistant.name}
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-600 uppercase tracking-wide">
                coach
              </span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              {message.timestamp}
            </span>
          </div>
        )}

        {/* Content Render area */}
        <div className="space-y-1">
          {renderFormattedContent(message.content)}
        </div>

        {/* Utility Toolbar for model responses */}
        {!isUser && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2 text-slate-400 group-hover:opacity-100 transition-all duration-200">
            {/* Left toolbar utilities */}
            <div className="flex items-center gap-1">
              <button
                onClick={handleCopy}
                title="Copy full message"
                className="rounded-lg p-1.5 hover:bg-slate-50 hover:text-slate-600 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>

              <button
                onClick={handleSpeak}
                title={isSpeaking ? 'Stop voice readout' : 'Speak response out loud'}
                className={`rounded-lg p-1.5 hover:bg-slate-50 transition-colors ${
                  isSpeaking ? 'text-blue-600 bg-blue-50 animate-pulse' : 'hover:text-slate-600'
                }`}
              >
                {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            </div>

            {/* Quality rating feedback buttons */}
            <div className="flex items-center gap-1 text-[11px] font-sans">
              <button
                onClick={() => setFeedback(feedback === 'liked' ? null : 'liked')}
                className={`flex h-7 items-center gap-1 rounded-lg px-2 hover:bg-slate-50 transition-colors ${
                  feedback === 'liked' ? 'text-emerald-600 font-semibold' : 'hover:text-slate-500'
                }`}
              >
                <ThumbsUp className="h-3 w-3" />
                {feedback === 'liked' && 'Helpful'}
              </button>
              <button
                onClick={() => setFeedback(feedback === 'disliked' ? null : 'disliked')}
                className={`flex h-7 items-center gap-1 rounded-lg px-2 hover:bg-slate-50 transition-colors ${
                  feedback === 'disliked' ? 'text-rose-600 font-semibold' : 'hover:text-slate-500'
                }`}
              >
                <ThumbsDown className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Short footer display if user message */}
        {isUser && (
          <div className="mt-1 text-right text-[10px] text-slate-400 font-sans">
            {message.timestamp}
          </div>
        )}
      </div>

      {/* User Avatar (only when isUser is true) */}
      {isUser && (
        <div className="w-9 h-9 bg-slate-800 text-white rounded-full flex items-center justify-center shrink-0 font-bold text-xs">
          {userInitials}
        </div>
      )}
    </motion.div>
  );
}
