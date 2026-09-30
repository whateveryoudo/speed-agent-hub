"use client";
import { createContext, useContext, useMemo } from "react";
import { useState, useCallback, useEffect } from "react";
import { type Thread, listThreads } from "@/features/chat/api/conversations";
type ThreadsContextValue = {
  threads: Thread[];
  refreshThreads: () => Promise<void>;
};
export const ThreadsContext = createContext<ThreadsContextValue | null>(null);
export function ThreadsProvider({ children }: { children: React.ReactNode }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const refreshThreads = useCallback(async () => {
    const threads = await listThreads();
    setThreads(threads);
  }, []);
  useEffect(() => {
    void refreshThreads().catch((error) => {
      console.error("refresh threads failed:", error);
    });
  }, [refreshThreads]);
  const value = useMemo(
    () => ({ threads, refreshThreads }),
    [threads, refreshThreads],
  );
  return (
    <ThreadsContext.Provider value={value}>{children}</ThreadsContext.Provider>
  );
}

export function useThreads() {
  const context = useContext(ThreadsContext);
  if (!context) {
    throw new Error("useThreads must be used within a ThreadsProvider");
  }
  return context;
}
