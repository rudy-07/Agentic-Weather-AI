import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/layout/AppShell.jsx';
import { Sidebar } from './components/sidebar';
import { MainPane } from './components/chat';
import { USE_LIVE_BACKEND } from './lib/config.js';
import { fetchAvailableModels, fetchBackendHealth, sendChatQuery } from './lib/api.js';
import { resolveMockWeatherResponse } from './lib/mockWeather.js';

const MOBILE_BREAKPOINT_QUERY = '(max-width: 900px)';
const STORAGE_KEY = 'agentic-weather-ai.conversations.v1';
const UNIT_STORAGE_KEY = 'agentic-weather-ai.unit.v1';
const MODEL_STORAGE_KEY = 'agentic-weather-ai.model.v1';
const LOCAL_MODEL_STORAGE_KEY = 'agentic-weather-ai.localModel.v1';

const isMobileViewport = () =>
  typeof window !== 'undefined' &&
  window.matchMedia(MOBILE_BREAKPOINT_QUERY).matches;

const getInitialSidebarState = () => !isMobileViewport();

function buildSampleTurnPair(userId, assistantId, content) {
  const response = resolveMockWeatherResponse(content);
  return [
    { id: userId, role: 'user', content, isSample: true },
    {
      id: assistantId,
      role: 'assistant',
      content: response.intro,
      weather: response.weather,
      isSample: true,
    },
  ];
}

const INITIAL_CONVERSATIONS = [];

function loadStoredUnit() {
  if (typeof window === 'undefined') return 'C';
  try {
    const saved = window.localStorage.getItem(UNIT_STORAGE_KEY);
    return saved === 'F' ? 'F' : 'C';
  } catch {
    return 'C';
  }
}

function loadStoredConversations() {
  if (typeof window === 'undefined') return INITIAL_CONVERSATIONS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CONVERSATIONS;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_CONVERSATIONS;
    }

    const valid = parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          Array.isArray(item.messages) &&
          (!USE_LIVE_BACKEND || (!item.isSample && !item.isExample && !item.id.startsWith('sample-')))
      )
      .map((item) => {
        const cleanedMessages = USE_LIVE_BACKEND
          ? item.messages
          : item.messages.filter((msg) => !msg?.isError);
        return {
          ...item,
          isExample: false,
          isSample: Boolean(item.isSample),
          messages: cleanedMessages,
        };
      })
      .filter((item) => item.messages.length > 0);

    return valid;
  } catch {
    return INITIAL_CONVERSATIONS;
  }
}

function normalizeStructuredWeather(structured) {
  if (!structured) return null;

  const hasContent =
    Boolean(structured.current) ||
    (Array.isArray(structured.hourly) && structured.hourly.length > 0) ||
    (Array.isArray(structured.seven_day) && structured.seven_day.length > 0) ||
    Boolean(structured.alert) ||
    Boolean(structured.insight);

  if (!hasContent) return null;

  return {
    isSample: false,
    current: structured.current || null,
    hourly: structured.hourly || null,
    sevenDay: structured.seven_day || null,
    alert: structured.alert || null,
    insight: structured.insight || null,
  };
}

function normalizeSources(sources) {
  if (!Array.isArray(sources)) return [];
  return sources
    .filter((item) => item && typeof item.name === 'string')
    .map((item) => ({
      name: item.name,
      updatedLabel: item.updated_label ?? item.updatedLabel ?? null,
      url: item.url ?? null,
    }));
}

function deriveConversationTitle(query) {
  const normalized = query.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 52) return normalized;
  return `${normalized.slice(0, 49).trimEnd()}...`;
}

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function App() {
  const [sidebarOpen, setSidebarOpen] = useState(getInitialSidebarState);
  const [conversations, setConversations] = useState(loadStoredConversations);
  const [activeConversationId, setActiveConversationId] = useState(null);
function loadStoredValue(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

  const [composerValue, setComposerValue] = useState('');
  const [pendingConversationId, setPendingConversationId] = useState(null);
  const [unit, setUnit] = useState(loadStoredUnit);
  const [backendHealth, setBackendHealth] = useState(null);
  const [modelOptions, setModelOptions] = useState([]);
  const [selectedModel, setSelectedModel] = useState(() => loadStoredValue(MODEL_STORAGE_KEY, 'auto'));
  const [localModelName, setLocalModelName] = useState(() => loadStoredValue(LOCAL_MODEL_STORAGE_KEY, ''));
  const submittingRef = useRef(false);

  const isSubmitting = pendingConversationId !== null;

  useEffect(() => {
    if (!USE_LIVE_BACKEND) return undefined;
    const controller = new AbortController();
    fetchBackendHealth({ signal: controller.signal })
      .then((data) => setBackendHealth(data))
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setBackendHealth({ status: 'offline' });
        }
      });
    fetchAvailableModels({ signal: controller.signal })
      .then((data) => {
        if (Array.isArray(data?.options)) {
          setModelOptions(data.options);
        }
        if (data?.local?.default_model && !loadStoredValue(LOCAL_MODEL_STORAGE_KEY, '')) {
          setLocalModelName(data.local.default_model);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(MODEL_STORAGE_KEY, selectedModel);
    } catch {
      // Ignore storage errors safely.
    }
  }, [selectedModel]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LOCAL_MODEL_STORAGE_KEY, localModelName);
    } catch {
      // Ignore storage errors safely.
    }
  }, [localModelName]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(UNIT_STORAGE_KEY, unit);
    } catch {
      // Ignore storage errors safely.
    }
  }, [unit]);

  const handleToggleUnit = useCallback(() => {
    setUnit((prev) => (prev === 'C' ? 'F' : 'C'));
  }, []);

  const handleClearConversations = useCallback(() => {
    setConversations([]);
    setActiveConversationId(null);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota or private-mode errors safely.
    }
  }, [conversations]);

  const activeConversation =
    conversations.find((item) => item.id === activeConversationId) ?? null;

  const closeSidebarOnMobile = useCallback(() => {
    if (isMobileViewport()) {
      setSidebarOpen(false);
    }
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveConversationId(null);
    closeSidebarOnMobile();
  }, [closeSidebarOnMobile]);

  const handleSelectConversation = useCallback(
    (conversationId) => {
      setActiveConversationId(conversationId);
      closeSidebarOnMobile();
    },
    [closeSidebarOnMobile]
  );

  const handleSubmitSampleQuery = useCallback(
    (content) => {
      const response = resolveMockWeatherResponse(content);
      const userMessage = {
        id: createId('msg'),
        role: 'user',
        content,
        isSample: true,
      };
      const assistantMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: response.intro,
        weather: response.weather,
        isSample: true,
      };

      const canAppendToActive =
        activeConversation !== null && !activeConversation.isExample;

      if (canAppendToActive) {
        const targetId = activeConversation.id;
        setConversations((prev) =>
          prev.map((conversation) => {
            if (conversation.id !== targetId) return conversation;
            const nextTitle =
              conversation.messages.length === 0
                ? deriveConversationTitle(content)
                : conversation.title;
            return {
              ...conversation,
              title: nextTitle,
              messages: [
                ...conversation.messages,
                userMessage,
                assistantMessage,
              ],
            };
          })
        );
      } else {
        const newConversation = {
          id: createId('conv'),
          title: deriveConversationTitle(content),
          isSample: true,
          isExample: false,
          messages: [userMessage, assistantMessage],
        };
        setConversations((prev) => [newConversation, ...prev]);
        setActiveConversationId(newConversation.id);
      }

      setComposerValue('');
      closeSidebarOnMobile();
    },
    [activeConversation, closeSidebarOnMobile]
  );

  const handleSubmitQuery = useCallback(
    async (rawQuery) => {
      const content = rawQuery.trim();
      if (!content || submittingRef.current) return;

      if (!USE_LIVE_BACKEND) {
        handleSubmitSampleQuery(content);
        return;
      }

      submittingRef.current = true;
      const userMessage = {
        id: createId('msg'),
        role: 'user',
        content,
        isSample: false,
      };

      const canAppendToActive =
        activeConversation !== null && !activeConversation.isSample;

      let targetId;
      let targetBackendConvId = null;

      if (canAppendToActive) {
        targetId = activeConversation.id;
        targetBackendConvId = activeConversation.backendConversationId ?? null;
        setConversations((prev) =>
          prev.map((conversation) => {
            if (conversation.id !== targetId) return conversation;
            const nextTitle =
              conversation.messages.length === 0
                ? deriveConversationTitle(content)
                : conversation.title;
            return {
              ...conversation,
              title: nextTitle,
              messages: [...conversation.messages, userMessage],
            };
          })
        );
      } else {
        targetId = createId('conv');
        const newConversation = {
          id: targetId,
          backendConversationId: null,
          title: deriveConversationTitle(content),
          isSample: false,
          isExample: false,
          messages: [userMessage],
        };
        setConversations((prev) => [newConversation, ...prev]);
        setActiveConversationId(targetId);
      }

      setPendingConversationId(targetId);
      setComposerValue('');
      closeSidebarOnMobile();

      try {
        const data = await sendChatQuery({
          message: content,
          conversationId: targetBackendConvId,
          model: selectedModel,
          localModel: localModelName,
        });

        const assistantMessage = {
          id: createId('msg'),
          role: 'assistant',
          isSample: false,
          content: data.reply,
          modelUsed: data.model_used || null,
          sources: normalizeSources(data.sources),
          weather: normalizeStructuredWeather(data.structured_weather),
        };

        setConversations((prev) =>
          prev.map((conversation) =>
            conversation.id === targetId
              ? {
                  ...conversation,
                  backendConversationId:
                    data.conversation_id || conversation.backendConversationId,
                  messages: [...conversation.messages, assistantMessage],
                }
              : conversation
          )
        );
      } catch (err) {
        const errorMessage = {
          id: createId('msg'),
          role: 'assistant',
          isSample: false,
          isError: true,
          content:
            err?.message ||
            'Unable to reach the weather backend. Please try again.',
          sources: [],
          weather: null,
        };
        setConversations((prev) =>
          prev.map((conversation) =>
            conversation.id === targetId
              ? {
                  ...conversation,
                  messages: [...conversation.messages, errorMessage],
                }
              : conversation
          )
        );
      } finally {
        submittingRef.current = false;
        setPendingConversationId(null);
      }
    },
    [activeConversation, closeSidebarOnMobile, handleSubmitSampleQuery, selectedModel, localModelName]
  );

  return (
    <AppShell
      sidebarOpen={sidebarOpen}
      onCloseSidebar={() => setSidebarOpen(false)}
      sidebar={
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
          unit={unit}
          onToggleUnit={handleToggleUnit}
          backendHealth={backendHealth}
          onClearConversations={handleClearConversations}
        />
      }
    >
      <MainPane
        activeConversation={activeConversation}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        composerValue={composerValue}
        onComposerChange={setComposerValue}
        onClearComposer={() => setComposerValue('')}
        onSubmitQuery={handleSubmitQuery}
        isSubmitting={isSubmitting}
        isActiveConversationLoading={
          activeConversation !== null &&
          pendingConversationId === activeConversation.id
        }
        unit={unit}
        modelOptions={modelOptions}
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        localModelName={localModelName}
        onLocalModelNameChange={setLocalModelName}
      />
    </AppShell>
  );
}

export default App;
