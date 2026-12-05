import { Settings } from 'lucide-react';
import { Button } from '../ui';

export function SidebarFooter({ settingsOpen, onToggleSettings }) {
  return (
    <div className="app-sidebar__footer-wrap">
      {settingsOpen ? (
        <div
          className="sidebar-settings-note"
          role="status"
          aria-live="polite"
        >
          Preferences and units will be configurable in an upcoming batch.
        </div>
      ) : null}

      <div className="app-sidebar__footer">
        <Button
          variant="ghost"
          size="sm"
          className="sidebar-settings-btn"
          aria-expanded={settingsOpen}
          onClick={onToggleSettings}
        >
          <Settings size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Settings</span>
        </Button>
        <span className="sidebar-version">Batch 2</span>
      </div>
    </div>
  );
}
