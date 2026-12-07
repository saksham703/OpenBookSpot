import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';
import type { Book } from '@core/models';

export interface BookRecommendation {
  book: Book;
  reasons: string[];
  score: number;
}

export interface RecommendationResponse {
  items: BookRecommendation[];
  personalization_source_count: number;
}

/** Explainable recommendations derived from the reader's library activity. */
@Injectable({ providedIn: 'root' })
export class RecommendationsApiService {
  private readonly http = inject(HttpClient);

  forReader(limit = 12): Observable<RecommendationResponse> {
    return this.http.get<RecommendationResponse>(`${API_BASE_URL}/recommendations`, { params: { limit: String(limit) } });
  }
}
