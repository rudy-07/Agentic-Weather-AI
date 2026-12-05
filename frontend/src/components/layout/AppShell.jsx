import { useEffect } from 'react';

export function AppShell({ sidebarOpen, onCloseSidebar, sidebar, children }) {
  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const handleKeyDown = (event) => {
      if (
        event.key === 'Escape' &&
        typeof window !== 'undefined' &&
        window.matchMedia('(max-width: 900px)').matches
      ) {
        onCloseSidebar();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, onCloseSidebar]);

  return (
    <div className="app-shell">
      {sidebarOpen ? (
        <div
          className="app-backdrop"
          aria-hidden="true"
          onClick={onCloseSidebar}
        />
      ) : null}

      {sidebar}
      {children}
    </div>
  );
}
