import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin, map, type Observable } from 'rxjs';

import { API_BASE_URL } from './api.config';

export interface ReadingGoal {
  year: number;
  target_books: number;
  completed_books: number;
  progress_percent: number;
  remaining_books: number;
}

interface LibraryAnalytics {
  year: number;
  completed_books: number;
  pages_read: number;
  currently_reading: number;
  total_books: number;
  goal: ReadingGoal | null;
}

export interface ReadingDashboard extends ReadingGoal {
  pages_read: number;
  currently_reading: number;
  total_books: number;
}

/** Reading challenge goals and aggregate progress. */
@Injectable({ providedIn: 'root' })
export class ReadingGoalsApiService {
  private readonly http = inject(HttpClient);

  get(year = new Date().getFullYear()): Observable<ReadingDashboard> {
    return forkJoin({
      analytics: this.http.get<LibraryAnalytics>(`${API_BASE_URL}/library/analytics`, { params: { year: String(year) } }),
      goal: this.http.get<ReadingGoal | null>(`${API_BASE_URL}/library/goals/${year}`),
    }).pipe(map(({ analytics, goal }) => this.toDashboard(year, analytics, goal)));
  }

  save(year: number, targetBooks: number): Observable<ReadingDashboard> {
    return this.http.put<ReadingGoal>(`${API_BASE_URL}/library/goals/${year}`, { target_books: targetBooks }).pipe(
      map((goal) => this.toDashboard(year, { year, completed_books: goal.completed_books, pages_read: 0, currently_reading: 0, total_books: 0, goal }, goal)),
    );
  }

  private toDashboard(year: number, analytics: LibraryAnalytics, goal: ReadingGoal | null): ReadingDashboard {
    const completed = goal?.completed_books ?? analytics.completed_books;
    const target = goal?.target_books ?? 24;
    return {
      year,
      target_books: target,
      completed_books: completed,
      progress_percent: goal?.progress_percent ?? Math.min(100, Math.round(completed * 100 / target)),
      remaining_books: goal?.remaining_books ?? Math.max(0, target - completed),
      pages_read: analytics.pages_read,
      currently_reading: analytics.currently_reading,
      total_books: analytics.total_books,
    };
  }
}
