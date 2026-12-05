import { TopBar } from './TopBar.jsx';
import { WelcomeScreen } from './WelcomeScreen.jsx';
import { ChatThread } from './ChatThread.jsx';
import { Composer } from './Composer.jsx';

export function MainPane({
  activeConversation,
  sidebarOpen,
  onToggleSidebar,
  composerValue,
  onComposerChange,
  onClearComposer,
  onSubmitQuery,
  isSubmitting = false,
  isActiveConversationLoading = false,
}) {
  const title = activeConversation
    ? activeConversation.title
    : 'Agentic Weather AI';

  return (
    <div className="app-main">
      <TopBar
        title={title}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={onToggleSidebar}
      />

      <main className="main-scroll">
        <div className="main-scroll__inner">
          {activeConversation ? (
            <ChatThread
              messages={activeConversation.messages}
              isLoading={isActiveConversationLoading}
            />
          ) : (
            <WelcomeScreen
              onSelectPrompt={onSubmitQuery}
              disabled={isSubmitting}
            />
          )}
        </div>
      </main>

      <Composer
        value={composerValue}
        onChange={onComposerChange}
        onSubmit={onSubmitQuery}
        onClear={onClearComposer}
        disabled={isSubmitting}
      />
    </div>
  );
}
