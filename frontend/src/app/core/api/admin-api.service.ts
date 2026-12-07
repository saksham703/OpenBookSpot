import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

import type { User } from '@core/models';
import { API_BASE_URL } from './api.config';

export interface AdminOverview {
  total_users: number;
  active_users: number;
  disabled_users: number;
  admin_users: number;
  catalogue_books: number;
  library_entries: number;
  favorite_entries: number;
  reviews: number;
  custom_shelves: number;
}

export interface AdminUser extends User {
  library_count: number;
  finished_count: number;
  favorite_count: number;
  review_count: number;
  shelf_count: number;
  goal_count: number;
  last_activity_at: string;
}

export interface AdminUserPage {
  items: AdminUser[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface AdminUserFilters {
  page: number;
  pageSize: number;
  search?: string;
  role?: 'user' | 'admin' | '';
  isActive?: 'true' | 'false' | '';
}

/** HTTP boundary for administrator-only dashboard operations. */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  overview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>(`${API_BASE_URL}/admin/overview`);
  }

  users(filters: AdminUserFilters): Observable<AdminUserPage> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('page_size', filters.pageSize);

    if (filters.search) params = params.set('search', filters.search);
    if (filters.role) params = params.set('role', filters.role);
    if (filters.isActive) params = params.set('is_active', filters.isActive);

    return this.http.get<AdminUserPage>(`${API_BASE_URL}/admin/users`, { params });
  }

  updateUser(
    userId: number,
    update: Partial<Pick<User, 'role' | 'is_active'>>,
  ): Observable<User> {
    return this.http.patch<User>(`${API_BASE_URL}/admin/users/${userId}`, update);
  }
}
