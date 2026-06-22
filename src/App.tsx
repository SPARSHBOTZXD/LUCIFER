/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, Send, Sparkles, BrainCircuit, RefreshCcw, AlertCircle, HelpCircle, ArrowRight, Flame } from 'lucide-react';

import { ASSISTANTS } from './data';
import { Assistant, ChatThread, UserProfile, UserStats, Message } from './types';
import Sidebar from './components/Sidebar';
import UserProfileModal from './components/UserProfileModal';
import ChatMessageItem from './components/ChatMessageItem';
import AssistantInfo from './components/AssistantInfo';

export default function App() {
  // 1. Initial State Loading from LocalStorage
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('ai_hub_profile');
    return saved ? JSON.parse(saved) : { name: 'Visitor', customContext: '' };
  });

  const [stats, setStats] = useState<UserStats>(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const saved = localStorage.getItem('ai_hub_stats');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Calculate dynamic streak days
        const lastActiveStr = parsed.lastActiveDate;
        if (!lastActiveStr) {
          return { ...parsed, streakDays: 1, lastActiveDate: todayStr };
        }
        if (lastActiveStr === todayStr) {
          return parsed;
        }
        const lastActiveDate = new Date(lastActiveStr);
        const todayDate = new Date(todayStr);
        const diffTime = Math.abs(todayDate.getTime() - lastActiveDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let newStreak = parsed.streakDays;
        if (diffDays === 1) {
          newStreak += 1;
        } else if (diffDays > 1) {
          newStreak = 1; // reset streak
        }

        return { ...parsed, streakDays: newStreak, lastActiveDate: todayStr };
      } catch (e) {
        return { totalMessages: 0, streakDays: 1, lastActiveDate: todayStr, chatsCreated: 5 };
      }
    }
    return { totalMessages: 0, streakDays: 1, lastActiveDate: todayStr, chatsCreated: 5 };
  });

  // Default welcome threads for all assistants
  const createDefaultThreads = (): ChatThread[] => {
    return ASSISTANTS.map(assistant => ({
      id: `default-${assistant.id}`,
      assistantId: assistant.id,
      title: `Welcome Session`,
      messages: [
        {
          id: `welcome-${assistant.id}-msg`,
          role: 'model',
          content: assistant.greeting,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ],
      updatedAt: new Date().toISOString()
    }));
  };

  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = localStorage.getItem('ai_hub_threads');
    return saved ? JSON.parse(saved) : createDefaultThreads();
  });

  const [selectedAssistant, setSelectedAssistant] = useState<Assistant>(() => {
    const activeId = localStorage.getItem('ai_hub_active_assistant_id');
    const matched = ASSISTANTS.find(a => a.id === activeId);
    return matched || ASSISTANTS[0];
  });

  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => {
    const activeId = localStorage.getItem('ai_hub_active_thread_id');
    if (activeId) return activeId;
    // fallback to first default thread for selected assistant
    const firstThread = createDefaultThreads().find(t => t.assistantId === ASSISTANTS[0].id);
    return firstThread ? firstThread.id : null;
  });

  // Interactive local states
  const [userInput, setUserInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // 2. Synchronize States with LocalStorage
  useEffect(() => {
    localStorage.setItem('ai_hub_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('ai_hub_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('ai_hub_threads', JSON.stringify(threads));
  }, [threads]);

  useEffect(() => {
    localStorage.setItem('ai_hub_active_assistant_id', selectedAssistant.id);
    // Auto toggle thread selection to matching assistant
    const matchedThreads = threads.filter(t => t.assistantId === selectedAssistant.id);
    if (matchedThreads.length > 0) {
      // Find active if fits, else first
      const hasActive = matchedThreads.some(t => t.id === activeThreadId);
      if (!hasActive) {
        setActiveThreadId(matchedThreads[0].id);
      }
    } else {
      // Create one
      handleCreateThread(selectedAssistant.id);
    }
  }, [selectedAssistant]);

  useEffect(() => {
    if (activeThreadId) {
      localStorage.setItem('ai_hub_active_thread_id', activeThreadId);
    }
  }, [activeThreadId]);

  // Handle auto scroll on stream
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threads, streamingContent, isStreaming]);

  // 3. Command Executions / Threads Handlers
  const handleCreateThread = (assistantId: string) => {
    const coach = ASSISTANTS.find(a => a.id === assistantId) || selectedAssistant;
    const newThread: ChatThread = {
      id: `thread-${Date.now()}`,
      assistantId,
      title: `Draft Chat Session`,
      messages: [
        {
          id: `welcome-${Date.now()}-msg`,
          role: 'model',
          content: coach.greeting,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ],
      updatedAt: new Date().toISOString()
    };

    setThreads(prev => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setStats(prev => ({ ...prev, chatsCreated: prev.chatsCreated + 1 }));
  };

  const handleDeleteThread = (threadId: string) => {
    // Avoid deleting the absolute last default thread without regenerating
    const updated = threads.filter(t => t.id !== threadId);
    if (updated.length === 0) {
      const regenerated = createDefaultThreads();
      setThreads(regenerated);
      const matched = regenerated.find(t => t.assistantId === selectedAssistant.id);
      setActiveThreadId(matched ? matched.id : regenerated[0].id);
      return;
    }

    setThreads(updated);

    // If the deleted thread was active, cycle to another thread
    if (activeThreadId === threadId) {
      const activeAssistantThreads = updated.filter(t => t.assistantId === selectedAssistant.id);
      if (activeAssistantThreads.length > 0) {
        setActiveThreadId(activeAssistantThreads[0].id);
      } else if (updated.length > 0) {
        // Fallback to absolute first thread
        const matchedAssistant = ASSISTANTS.find(a => a.id === updated[0].assistantId) || ASSISTANTS[0];
        setSelectedAssistant(matchedAssistant);
        setActiveThreadId(updated[0].id);
      }
    }
  };

  // Switch assistant triggers active thread check
  const handleSelectAssistant = (assistant: Assistant) => {
    setSelectedAssistant(assistant);
    const related = threads.filter(t => t.assistantId === assistant.id);
    if (related.length > 0) {
      setActiveThreadId(related[0].id);
    } else {
      handleCreateThread(assistant.id);
    }
    setMobileMenuOpen(false); // Close responsive drawer
  };

  // Submit Prompt to Server Proxy Endpoint
  const handleSubmitPrompt = async (e?: React.FormEvent, customPromptText?: string) => {
    if (e) e.preventDefault();
    const textToSend = (customPromptText || userInput).trim();
    if (!textToSend || isStreaming) return;

    setErrorMessage(null);
    setUserInput('');

    // Fetch active thread
    const activeThread = threads.find(t => t.id === activeThreadId);
    if (!activeThread) {
      setErrorMessage("No active chat thread session found.");
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Append to internal UI thread immediately
    const updatedMessages = [...activeThread.messages, userMsg];
    
    // Auto title rename checks
    let updatedTitle = activeThread.title;
    if (activeThread.messages.length <= 1 || activeThread.title === 'Welcome Session' || activeThread.title === 'Draft Chat Session') {
      updatedTitle = textToSend.length > 28 ? textToSend.slice(0, 28) + '...' : textToSend;
    }

    setThreads(prev => prev.map(t => {
      if (t.id === activeThreadId) {
        return {
          ...t,
          title: updatedTitle,
          messages: updatedMessages,
          updatedAt: new Date().toISOString()
        };
      }
      return t;
    }));

    // Update statistics
    setStats(prev => {
      const withIncrement = { ...prev, totalMessages: prev.totalMessages + 1 };
      // update last active calculation
      const todayStr = new Date().toISOString().split('T')[0];
      if (prev.lastActiveDate !== todayStr) {
        const lastActiveDate = new Date(prev.lastActiveDate);
        const todayDate = new Date(todayStr);
        const diffDays = Math.ceil(Math.abs(todayDate.getTime() - lastActiveDate.getTime()) / (1000 * 60 * 60 * 24));
        const newStreak = diffDays === 1 ? prev.streakDays + 1 : 1;
        return { ...withIncrement, streakDays: newStreak, lastActiveDate: todayStr };
      }
      return withIncrement;
    });

    // 4. Ingest and Stream from Server SSE
    setIsStreaming(true);
    setStreamingContent('');

    try {
      // Build personalized layout instruction additions
      let adaptedInstruction = selectedAssistant.systemInstruction;
      if (profile.name !== 'Visitor' || profile.customContext) {
        adaptedInstruction += `\n\nAdvisory User Context:\n- You are assisting user name: "${profile.name}". Maintain a warm focus aligning with this name.`;
        if (profile.customContext) {
          adaptedInstruction += `\n- The user's active goals and learning profile metrics: "${profile.customContext}". Securely adapt your analogies, depth, advice, and task directions to suit this specific situation.`;
        }
      }

      // We exclude the initial welcome message from LLM memory so code or advisor context doesn't get confused
      const queryPayload = updatedMessages.filter(m => !m.id.startsWith('welcome-'));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: queryPayload,
          systemInstruction: adaptedInstruction
        })
      });

      if (!response.ok) {
        const errVal = await response.text();
        throw new Error(errVal || 'Internal connection failure calling AI assistant.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Your browser environment does not support readable streams.');
      }

      const decoder = new TextDecoder();
      let accumulatedText = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonText = line.slice(6).trim();
            if (jsonText === '[DONE]') continue;
            if (jsonText) {
              try {
                const parsed = JSON.parse(jsonText);
                if (parsed.error) {
                  throw new Error(parsed.error);
                }
                if (parsed.text) {
                  accumulatedText += parsed.text;
                  setStreamingContent(accumulatedText);
                }
              } catch (e) {
                // Ignore parsing of partial fragments, let them join
              }
            }
          }
        }
      }

      // Stream successfully completed, finalize thread state
      const assistantMessageId = `model-${Date.now()}`;
      const assistantMsg: Message = {
        id: assistantMessageId,
        role: 'model',
        content: accumulatedText || "I understand. Let's look closer at that.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setThreads(prev => prev.map(t => {
        if (t.id === activeThreadId) {
          return {
            ...t,
            messages: [...t.messages, assistantMsg],
            updatedAt: new Date().toISOString()
          };
        }
        return t;
      }));

    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An issue occurred while fetching response. Please confirm your Settings > Secrets key configuration is active.");
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  const handleResetThread = () => {
    if (!activeThreadId) return;
    setThreads(prev => prev.map(t => {
      if (t.id === activeThreadId) {
        return {
          ...t,
          title: 'Draft Chat Session',
          messages: [
            {
              id: `welcome-${Date.now()}-msg`,
              role: 'model',
              content: selectedAssistant.greeting,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ],
          updatedAt: new Date().toISOString()
        };
      }
      return t;
    }));
    setErrorMessage(null);
  };

  const activeThread = threads.find(t => t.id === activeThreadId);

  return (
    <div id="app-viewport-container" className="flex h-screen w-screen bg-white text-slate-900 overflow-hidden">
      
      {/* 1. Responsive Sidebar Sliding Panel */}
      {/* Desktop static display */}
      <div className="hidden md:block w-72 shrink-0 h-full">
        <Sidebar
          selectedAssistant={selectedAssistant}
          onSelectAssistant={handleSelectAssistant}
          threads={threads}
          activeThreadId={activeThreadId}
          onSelectThread={setActiveThreadId}
          onCreateThread={handleCreateThread}
          onDeleteThread={handleDeleteThread}
          onOpenProfile={() => setIsProfileModalOpen(true)}
          profile={profile}
          stats={stats}
        />
      </div>

      {/* Mobile slid-over panel */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-76 h-full max-w-[85vw] flex"
            >
              <Sidebar
                selectedAssistant={selectedAssistant}
                onSelectAssistant={handleSelectAssistant}
                threads={threads}
                activeThreadId={activeThreadId}
                onSelectThread={(tid) => {
                  setActiveThreadId(tid);
                  setMobileMenuOpen(false);
                }}
                onCreateThread={handleCreateThread}
                onDeleteThread={handleDeleteThread}
                onOpenProfile={() => {
                  setIsProfileModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                profile={profile}
                stats={stats}
              />
              {/* Close Button */}
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-4 -right-12 p-2 rounded-xl bg-slate-905 text-white/80 hover:text-white hover:bg-slate-900 shadow-md backdrop-blur-sm flex items-center justify-center transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Main Chat Canvas */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Navigation / Header Bar */}
        <header className="h-20 bg-white border-b border-slate-100 px-6 md:px-10 flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <Menu className="h-5.5 w-5.5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse shrink-0"></div>
              <div>
                <h2 className="font-sans font-bold text-base text-slate-800 tracking-tight leading-snug">
                  {selectedAssistant.name}
                </h2>
                <p className="text-xs text-slate-400 font-medium truncate max-w-56 sm:max-w-md">
                  {selectedAssistant.title}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Info toggle */}
            <button
              onClick={() => setShowInfo(!showInfo)}
              title="Toggle Assistant Guidelines"
              className={`hidden sm:flex px-4 py-2.5 text-xs border rounded-lg font-semibold uppercase tracking-wider transition-all active:scale-95 items-center gap-1.5 ${
                showInfo
                  ? 'bg-slate-900 border-transparent text-white hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <BrainCircuit className="h-3.5 w-3.5" />
              <span>{showInfo ? 'Hide Blueprint' : 'Show Blueprint'}</span>
            </button>

            {/* Clear thread trigger */}
            <button
              onClick={handleResetThread}
              title="Reset conversation"
              className="px-4 py-2.5 text-xs border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-rose-500 rounded-lg font-semibold uppercase tracking-wider transition-all active:scale-95 flex items-center gap-1.5"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </header>

        {/* Content columns (Chat + Info Panel) */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Chat message flow container */}
          <div className="flex-1 flex flex-col h-full overflow-y-auto px-6 md:px-10 py-8 space-y-6 scrollbar-thin scroll-smooth bg-white">
            {activeThread && activeThread.messages.map((msg) => (
              <ChatMessageItem
                key={msg.id}
                message={msg}
                assistant={selectedAssistant}
              />
            ))}

            {/* Streaming block element */}
            {isStreaming && streamingContent && (
              <ChatMessageItem
                message={{
                  id: 'streaming-preview',
                  role: 'model',
                  content: streamingContent,
                  timestamp: 'Generating...'
                }}
                assistant={selectedAssistant}
              />
            )}

            {/* Waiting indicator when zero parsed text has returned yet */}
            {isStreaming && !streamingContent && (
              <div className="flex gap-4 justify-start items-start py-2.5">
                <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0 font-bold text-xs">
                  {selectedAssistant.name.charAt(0).toUpperCase()}
                </div>
                <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none p-5 shadow-sm text-slate-700">
                  <div className="flex items-center gap-2 text-slate-400 font-medium text-xs">
                    <span>{selectedAssistant.name} is drafting a response</span>
                    <span className="flex space-x-1 ml-1.5">
                      <span className="h-1 w-1 bg-blue-600 rounded-full animate-bounce" />
                      <span className="h-1 w-1 bg-blue-600 rounded-full animate-bounce [animation-delay:_0.2s]" />
                      <span className="h-1 w-1 bg-blue-600 rounded-full animate-bounce [animation-delay:_0.4s]" />
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Empty stats prompts welcoming splash */}
            {activeThread && activeThread.messages.length <= 1 && !isStreaming && (
              <div className="pt-4 max-w-lg mx-auto w-full space-y-4 text-center font-sans">
                <p className="text-[11px] tracking-wider text-slate-450 font-bold uppercase">
                  ⚡ Suggested Starts
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {selectedAssistant.samplePrompts.map((pText, i) => (
                    <button
                      key={i}
                      onClick={() => handleSubmitPrompt(undefined, pText)}
                      className="text-left w-full rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-705 font-sans flex items-center justify-between group transition-all hover:bg-slate-100 hover:border-slate-300 active:scale-[0.99]"
                    >
                      <span>{pText}</span>
                      <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>

                {profile.name === 'Visitor' && (
                  <div className="rounded-2xl bg-blue-50/55 border border-blue-100 p-5 font-sans text-left flex gap-3.5 items-start">
                    <Sparkles className="h-5 w-5 text-blue-600 shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <h4 className="text-xs font-bold text-blue-900 mb-0.5">Want Personalized Support?</h4>
                      <p className="text-[11px] leading-relaxed text-slate-500 mb-2">
                        Configure your user profile and specific goals (Click "Settings" at the sidebar bottom) to allow the coaches to customize their advice just for you!
                      </p>
                      <button
                        onClick={() => setIsProfileModalOpen(true)}
                        className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        Set Profile Now <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Error notifications block */}
            {errorMessage && (
              <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4 text-rose-800 dark:border-rose-900/30 dark:bg-rose-950/10 dark:text-rose-400 flex items-start gap-2.5 font-sans">
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-500 mt-0.5" />
                <div className="flex-1 text-xs leading-normal">
                  <strong className="block font-bold mb-0.5">Coaching Link Error</strong>
                  {errorMessage}
                </div>
                <button
                  onClick={() => setErrorMessage(null)}
                  className="text-xs font-semibold hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 3. Guide Information Panel (Right Column on desktop) */}
          {showInfo && (
            <div className="hidden lg:block w-76 h-full border-l border-slate-100 p-5 bg-white overflow-y-auto shrink-0 dark:border-slate-800 dark:bg-slate-900/50 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-sans font-bold text-xs text-slate-500 uppercase tracking-wider">
                  Active Assistant Blueprint
                </h3>
                <button
                  onClick={() => setShowInfo(false)}
                  className="rounded p-1 hover:bg-slate-100 text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <AssistantInfo assistant={selectedAssistant} />
            </div>
          )}

        </div>

        {/* 4. Chat input panel footer */}
        <footer className="bg-white p-6 md:p-8 pt-2 shrink-0">
          <form onSubmit={handleSubmitPrompt} className="max-w-3xl mx-auto">
            
            <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-blue-100/60 focus-within:border-blue-400 transition-all">
              {/* Input field */}
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={`Describe how I can help you today with ${selectedAssistant.name}...`}
                disabled={isStreaming}
                maxLength={2000}
                className="flex-1 bg-transparent border-none outline-none px-4 py-3 text-sm text-slate-850 placeholder:text-slate-400 focus:outline-none focus:ring-0"
              />

              {/* Custom context badge indicators */}
              {(profile.name !== 'Visitor' || profile.customContext) && (
                <span className="hidden sm:inline-flex mr-2.5 items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-600 border border-blue-100/40">
                  Goal Mode
                </span>
              )}

              {/* Send triggering button */}
              <button
                type="submit"
                disabled={!userInput.trim() || isStreaming}
                className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 ${
                  userInput.trim() && !isStreaming
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-95'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Prompt instruction footer meta */}
          <div className="max-w-3xl mx-auto flex items-center justify-between mt-3 px-1 text-[10px] font-medium tracking-wide text-slate-400">
            <span>Powered by <strong>gemini-3.5-flash</strong> on the server side</span>
            <span>{userInput.length}/2000 characters</span>
          </div>
        </footer>

      </div>

      {/* Profile/Context settings personalization editor */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={profile}
        onSave={(newProfile) => {
          setProfile(newProfile);
          // Set welcoming toast or flash
        }}
      />

    </div>
  );
}
