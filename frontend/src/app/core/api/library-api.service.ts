import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';
import type { Book } from '@core/models';

export type ReadingStatus = 'want_to_read' | 'reading' | 'finished';

export interface LibraryEntry {
  book: Book;
  status: ReadingStatus;
  current_page?: number | null;
  progress_percent?: number;
  started_at?: string | null;
  finished_at?: string | null;
  updated_at?: string;
}

export interface LibraryUpdate {
  status: ReadingStatus;
  current_page?: number;
}

/** Personal-library persistence boundary. */
@Injectable({ providedIn: 'root' })
export class LibraryApiService {
  private readonly http = inject(HttpClient);

  list(): Observable<LibraryEntry[]> {
    return this.http.get<LibraryEntry[]>(`${API_BASE_URL}/library`);
  }

  update(bookId: number, update: LibraryUpdate): Observable<LibraryEntry> {
    return this.http.put<LibraryEntry>(`${API_BASE_URL}/library/${bookId}`, update);
  }

  updateProgress(bookId: number, update: Partial<LibraryUpdate>): Observable<LibraryEntry> {
    return this.http.patch<LibraryEntry>(`${API_BASE_URL}/library/${bookId}/progress`, update);
  }

  remove(bookId: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/library/${bookId}`);
  }
}
