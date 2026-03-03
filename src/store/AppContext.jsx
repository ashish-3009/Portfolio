import { createContext, useContext, useState, useCallback, useRef } from 'react';

// ─── Constants ────────────────────────────────────────────────────────────────
export const SECTIONS = {
  HERO:     'hero',
  ABOUT:    'about',
  PROJECTS: 'projects',
  CONTACT:  'contact',
};

// ─── Context Definition ───────────────────────────────────────────────────────
const AppContext = createContext(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AppProvider({ children }) {
  const [activeSection,   setActiveSection]   = useState(SECTIONS.HERO);
  const [focusedProject,  setFocusedProject]  = useState(null);
  const [scrollProgress,  setScrollProgress]  = useState(0);
  const [isLoaded,        setIsLoaded]        = useState(false);

  // Mutable scroll ref so 3D scene can read without re-rendering DOM
  const scrollRef = useRef(0);

  const focusProject = useCallback((id) => {
    setFocusedProject((prev) => (prev === id ? null : id)); // toggle
    setActiveSection(SECTIONS.PROJECTS);
  }, []);

  const clearFocus = useCallback(() => {
    setFocusedProject(null);
  }, []);

  // Keep the ref in sync (called every rAF from SceneContent)
  const syncScrollProgress = useCallback((t) => {
    scrollRef.current = t;
    setScrollProgress(t);
  }, []);

  const value = {
    activeSection,
    setActiveSection,
    focusedProject,
    focusProject,
    clearFocus,
    scrollProgress,
    scrollRef,
    setScrollProgress: syncScrollProgress,
    isLoaded,
    setIsLoaded,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within <AppProvider>');
  return ctx;
}
