import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin, map, of, switchMap, type Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';
import type { Book } from '@core/models';

export interface CustomShelf {
  id: number;
  name: string;
  description: string | null;
  color: string;
  book_count: number;
  books: Book[];
  updated_at: string;
}

export interface ShelfInput {
  name: string;
  description?: string;
  color: string;
}

/** User-owned custom collections and membership management. */
@Injectable({ providedIn: 'root' })
export class ShelvesApiService {
  private readonly http = inject(HttpClient);

  list(): Observable<CustomShelf[]> {
    return this.http.get<CustomShelf[]>(`${API_BASE_URL}/shelves`).pipe(
      switchMap((shelves) => shelves.length ? forkJoin(shelves.map((shelf) => this.get(shelf.id))) : of([])),
    );
  }

  get(id: number): Observable<CustomShelf> {
    return this.http.get<CustomShelf>(`${API_BASE_URL}/shelves/${id}`);
  }

  create(input: ShelfInput): Observable<CustomShelf> {
    return this.http.post<CustomShelf>(`${API_BASE_URL}/shelves`, input).pipe(
      map((shelf) => ({ ...shelf, books: [] })),
    );
  }

  update(id: number, input: ShelfInput): Observable<CustomShelf> {
    return this.http.patch<CustomShelf>(`${API_BASE_URL}/shelves/${id}`, input).pipe(
      switchMap(() => this.get(id)),
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/shelves/${id}`);
  }

  addBook(shelfId: number, bookId: number): Observable<void> {
    return this.http.put<void>(`${API_BASE_URL}/shelves/${shelfId}/books/${bookId}`, {});
  }

  removeBook(shelfId: number, bookId: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/shelves/${shelfId}/books/${bookId}`);
  }
}
