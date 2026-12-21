import { Settings, Trash2 } from 'lucide-react';
import { Button } from '../ui';

export function SidebarFooter({
  settingsOpen,
  onToggleSettings,
  unit = 'C',
  onToggleUnit,
  backendHealth = null,
  hasConversations = false,
  onClearConversations,
}) {
  const statusLabel = !backendHealth
    ? 'Checking...'
    : backendHealth.status === 'ok'
    ? `Live · ${backendHealth.locations_count ?? 0} cities`
    : backendHealth.status === 'degraded'
    ? 'Degraded (check keys)'
    : 'Offline';

  return (
    <div className="app-sidebar__footer-wrap">
      {settingsOpen ? (
        <div
          className="sidebar-settings-note"
          role="region"
          aria-label="Application settings"
        >
          <div className="sidebar-settings-row">
            <span>Temperature unit</span>
            <button
              type="button"
              className="sidebar-unit-toggle"
              onClick={onToggleUnit}
            >
              °{unit}
            </button>
          </div>
          <div className="sidebar-settings-row">
            <span>Backend</span>
            <span className="sidebar-health-label">{statusLabel}</span>
          </div>
          {hasConversations ? (
            <button
              type="button"
              className="sidebar-clear-btn"
              onClick={onClearConversations}
            >
              <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
              <span>Clear history</span>
            </button>
          ) : null}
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
        <span className="sidebar-version">
          {backendHealth?.status === 'ok' ? 'IMD Live' : 'v1.0'}
        </span>
      </div>
    </div>
  );
}
