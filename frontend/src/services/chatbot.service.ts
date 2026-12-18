import { apiClient } from '@/services/api';
import { ApiResponse, RecommendedListingItem } from '@/types';

export interface ExtractedCriteria {
  transaction_type?: 'SALE' | 'RENT';
  category_id?: number;
  category_name?: string;
  province?: string;
  district?: string;
  budget_min?: number;
  budget_max?: number;
  area_min?: number;
  area_max?: number;
  bedrooms?: number;
  features?: string[];
}

export interface ChatMessageResponse {
  id: number;
  session_id: string;
  sender: 'USER' | 'ASSISTANT';
  message_text: string;
  created_at: string;
  listings: RecommendedListingItem[];
  suggestions: string[];
  extracted_criteria?: ExtractedCriteria;
  is_clarification: boolean;
}

export interface ChatSessionResponse {
  id: string;
  session_title: string;
  user_id?: number;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface SendMessageRequest {
  session_id?: string | null;
  message: string;
}

export const chatbotService = {
  async sendMessage(payload: SendMessageRequest): Promise<ChatMessageResponse> {
    const res = await apiClient.post<ApiResponse<ChatMessageResponse>>(
      '/chatbot/message',
      payload
    );
    return res.data.data;
  },

  async sendMessageStream(
    payload: SendMessageRequest,
    onToken: (token: string) => void,
    onComplete: (data: ChatMessageResponse) => void,
    onError?: (err: Error) => void
  ): Promise<void> {
    try {
      const rawBase = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')).trim().replace(/\/+$/, '');
      const prefix = import.meta.env.VITE_API_V1_PREFIX || '/api/v1';
      const baseURL = rawBase ? `${rawBase}${prefix}` : prefix;
      const token = localStorage.getItem('access_token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${baseURL}/chatbot/message/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`HTTP streaming error! status: ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No readable stream available');
      const decoder = new TextDecoder();
      let buffer = '';
      let isStreaming = true;

      while (isStreaming) {
        const { done, value } = await reader.read();
        if (done) {
          isStreaming = false;
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const block of lines) {
          const eventMatch = block.match(/event:\s*(\w+)/);
          const dataMatch = block.match(/data:\s*(.*)/);
          if (!eventMatch || !dataMatch) continue;

          const event = eventMatch[1];
          const dataStr = dataMatch[1];

          if (event === 'token') {
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.token) onToken(parsed.token);
            } catch {
              // Ignore partial JSON parse errors
            }
          } else if (event === 'complete') {
            try {
              const fullData = JSON.parse(dataStr) as ChatMessageResponse;
              onComplete(fullData);
            } catch {
              // Ignore partial JSON parse errors
            }
          }
        }
      }
    } catch (err: unknown) {
      if (onError && err instanceof Error) onError(err);
      else throw err;
    }
  },

  async getSessions(): Promise<ChatSessionResponse[]> {
    const res = await apiClient.get<ApiResponse<ChatSessionResponse[]>>(
      '/chatbot/sessions'
    );
    return res.data.data;
  },

  async getSessionMessages(sessionId: string): Promise<ChatMessageResponse[]> {
    const res = await apiClient.get<ApiResponse<ChatMessageResponse[]>>(
      `/chatbot/sessions/${sessionId}/messages`
    );
    return res.data.data;
  },

  async deleteSession(sessionId: string): Promise<boolean> {
    const res = await apiClient.delete<ApiResponse<{ session_id: string; deleted: boolean }>>(
      `/chatbot/sessions/${sessionId}`
    );
    return res.data.success;
  },
};
