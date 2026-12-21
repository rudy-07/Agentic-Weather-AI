/**
 * Frontend API Client for Agentic Weather AI FastAPI Backend
 */

async function parseErrorDetail(response) {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg;
    }
  } catch {
    // Ignore non-JSON error body
  }
  return `Request failed with status ${response.status}.`;
}

/**
 * Check FastAPI backend health and non-secret configuration readiness.
 * @param {{ signal?: AbortSignal }} [options]
 */
export async function fetchBackendHealth(options = {}) {
  const response = await fetch('/api/health', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }

  return response.json();
}

export async function fetchAvailableModels(options = {}) {
  const response = await fetch('/api/models', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }

  return response.json();
}

/**
 * Send a weather chat query to POST /api/chat.
 * @param {{ message: string, conversationId?: string | null, model?: string, localModel?: string | null, signal?: AbortSignal }} params
 */
export async function sendChatQuery({
  message,
  conversationId,
  model = 'auto',
  localModel = null,
  signal,
}) {
  let response;
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        message,
        conversation_id: conversationId || null,
        model: model || 'auto',
        local_model: model === 'local' && localModel ? localModel : null,
      }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(
      'Unable to reach the weather backend at /api/chat. Ensure the FastAPI server is running.'
    );
  }

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }

  return response.json();
}
