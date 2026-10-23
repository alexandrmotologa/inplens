import { useState, useEffect, useCallback, useRef } from 'react';
import {
  INPLens,
  INPStats,
  InteractionRecord,
  ReflowIncident,
  LoafRecord,
  exportSessionData,
  generateMarkdownReport,
  triggerFileDownload,
} from 'inplens';

export function useInpData() {
  const lensRef = useRef<INPLens | null>(null);
  const [stats, setStats] = useState<INPStats>({
    currentINP: 0,
    currentCategory: 'good',
    interactionCount: 0,
    p50: 0,
    p75: 0,
    p90: 0,
    p95: 0,
    p99: 0,
    max: 0,
  });
  const [interactions, setInteractions] = useState<InteractionRecord[]>([]);
  const [reflows, setReflows] = useState<ReflowIncident[]>([]);
  const [loafs, setLoafs] = useState<LoafRecord[]>([]);
  const [selectedInteraction, setSelectedInteraction] = useState<InteractionRecord | null>(null);
  const [isObserving, setIsObserving] = useState<boolean>(true);

  useEffect(() => {
    // Check if an instance is already created on window
    let lensInstance: INPLens;
    if (typeof window !== 'undefined' && window.__INPLENS__) {
      lensInstance = window.__INPLENS__;
    } else {
      lensInstance = new INPLens({
        autoInjectHud: false, // In the studio dashboard, we present the full UI
        enableLoaf: true,
        enableReflowDetector: true,
      });
      if (typeof window !== 'undefined') {
        window.__INPLENS__ = lensInstance;
      }
    }
    lensRef.current = lensInstance;
    lensInstance.start();
    setIsObserving(true);

    // Initial load
    setStats(lensInstance.getStats());
    setInteractions(lensInstance.getInteractions());
    setReflows(lensInstance.getReflows());
    setLoafs(lensInstance.buffer.getLoafRecords());

    // Subscribe to buffer events
    const unsubscribe = lensInstance.buffer.subscribe(() => {
      setStats(lensInstance.getStats());
      setInteractions(lensInstance.getInteractions());
      setReflows(lensInstance.getReflows());
      setLoafs(lensInstance.buffer.getLoafRecords());
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const clearData = useCallback(() => {
    if (lensRef.current) {
      lensRef.current.clear();
      setSelectedInteraction(null);
    }
  }, []);

  const toggleObserving = useCallback(() => {
    if (!lensRef.current) return;
    if (isObserving) {
      lensRef.current.stop();
      setIsObserving(false);
    } else {
      lensRef.current.start();
      setIsObserving(true);
    }
  }, [isObserving]);

  const exportJson = useCallback(() => {
    if (!lensRef.current) return;
    const session = exportSessionData(lensRef.current.buffer);
    triggerFileDownload(
      JSON.stringify(session, null, 2),
      `inplens-session-${Date.now()}.json`,
      'application/json'
    );
  }, []);

  const exportMarkdown = useCallback(() => {
    if (!lensRef.current) return;
    const session = exportSessionData(lensRef.current.buffer);
    const md = generateMarkdownReport(session);
    triggerFileDownload(md, `inplens-audit-${Date.now()}.md`, 'text/markdown');
  }, []);

  return {
    lens: lensRef.current,
    stats,
    interactions,
    reflows,
    loafs,
    selectedInteraction,
    setSelectedInteraction,
    isObserving,
    toggleObserving,
    clearData,
    exportJson,
    exportMarkdown,
  };
}
