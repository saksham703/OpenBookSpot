import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  notice?: string;
}

interface ChatResponse {
  reply: string;
  notice?: string;
}

/** Authenticated client for the OpenBookSpot book concierge. */
@Injectable({ providedIn: 'root' })
export class AiApiService {
  private readonly http = inject(HttpClient);

  chat(message: string, history: ChatMessage[] = [], bookId?: number): Observable<ChatResponse> {
    const cleanHistory = history.map(({ role, content }) => ({ role, content }));
    return this.http.post<ChatResponse>(`${API_BASE_URL}/ai/chat`, {
      message,
      history: cleanHistory,
      book_id: bookId,
    });
  }
}
