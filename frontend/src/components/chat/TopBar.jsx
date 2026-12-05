import { PanelLeft } from 'lucide-react';
import { Badge, Button } from '../ui';
import { USE_LIVE_BACKEND } from '../../lib/config.js';

export function TopBar({
  title,
  sidebarOpen,
  onToggleSidebar,
}) {
  return (
    <header className="app-topbar">
      <div className="app-topbar__left">
        <Button
          variant="ghost"
          size="icon"
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Open sidebar'}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
          onClick={onToggleSidebar}
        >
          <PanelLeft size={18} strokeWidth={1.75} />
        </Button>

        <span className="app-topbar__title" title={title}>
          {title}
        </span>
      </div>

      {USE_LIVE_BACKEND ? (
        <Badge variant="accent">Live API</Badge>
      ) : (
        <Badge variant="neutral" className="sample-pill">
          <span className="sample-tag">SAMPLE</span>
          <span>Sample Mode</span>
        </Badge>
      )}
    </header>
  );
}
