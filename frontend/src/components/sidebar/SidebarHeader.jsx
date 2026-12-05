import { CloudSun, PanelLeftClose } from 'lucide-react';
import { Button } from '../ui';

export function SidebarHeader({ onCollapse }) {
  return (
    <div className="app-sidebar__header">
      <div className="app-brand">
        <span className="app-brand__mark" aria-hidden="true">
          <CloudSun size={15} strokeWidth={1.85} />
        </span>
        <span className="app-brand__name">Agentic Weather</span>
      </div>

      <Button
        variant="ghost"
        size="icon"
        aria-label="Collapse sidebar"
        onClick={onCollapse}
      >
        <PanelLeftClose size={17} strokeWidth={1.75} />
      </Button>
    </div>
  );
}
