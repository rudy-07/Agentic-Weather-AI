import { useState } from 'react';
import { SidebarHeader } from './SidebarHeader.jsx';
import { NewChatButton } from './NewChatButton.jsx';
import { ConversationList } from './ConversationList.jsx';
import { SidebarFooter } from './SidebarFooter.jsx';

export function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  unit = 'C',
  onToggleUnit,
  backendHealth = null,
  onClearConversations,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <aside
      id="app-sidebar"
      aria-label="Workspace navigation"
      aria-hidden={!isOpen}
      className={`app-sidebar ${isOpen ? '' : 'app-sidebar--collapsed'}`.trim()}
    >
      <SidebarHeader onCollapse={onClose} />

      <div className="app-sidebar__actions">
        <NewChatButton
          onClick={onNewChat}
          isWelcomeActive={activeConversationId === null}
        />
      </div>

      <div className="app-sidebar__body">
        <ConversationList
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={onSelectConversation}
        />
      </div>

      <SidebarFooter
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((prev) => !prev)}
        unit={unit}
        onToggleUnit={onToggleUnit}
        backendHealth={backendHealth}
        hasConversations={conversations.length > 0}
        onClearConversations={onClearConversations}
      />
    </aside>
  );
}
