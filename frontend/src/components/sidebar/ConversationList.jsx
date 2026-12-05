import { ConversationItem } from './ConversationItem.jsx';

export function ConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
}) {
  const recentConversations = conversations.filter((item) => !item.isExample);
  const exampleConversations = conversations.filter((item) => item.isExample);

  return (
    <nav className="conversation-list" aria-label="Conversations">
      <div className="conversation-group">
        <div className="app-sidebar__section-label">Recent</div>

        {recentConversations.length === 0 ? (
          <p className="conversation-list__empty">
            Your weather conversations will appear here.
          </p>
        ) : (
          <ul className="conversation-list__items">
            {recentConversations.map((conversation) => (
              <li key={conversation.id}>
                <ConversationItem
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  onSelect={onSelectConversation}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {exampleConversations.length > 0 ? (
        <div className="conversation-group conversation-group--samples">
          <div className="app-sidebar__section-row">
            <span className="app-sidebar__section-label">Examples</span>
            <span className="sample-tag">SAMPLE</span>
          </div>

          <ul className="conversation-list__items">
            {exampleConversations.map((conversation) => (
              <li key={conversation.id}>
                <ConversationItem
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  onSelect={onSelectConversation}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </nav>
  );
}
