import { Injectable, inject, signal } from '@angular/core';

import { BooksApiService } from '@core/api/books-api.service';

/** Shared, per-user cache for catalog-wide favorite-heart state. */
@Injectable({ providedIn: 'root' })
export class FavoriteStateService {
  private readonly booksApi = inject(BooksApiService);
  private readonly favoriteIds = signal<ReadonlySet<number>>(new Set());
  private readonly loadedUserId = signal<number | null>(null);
  private loadingUserId: number | null = null;
  private requestVersion = 0;
  private readonly overrides = new Map<number, boolean>();

  ensureLoaded(userId: number): void {
    if (this.loadedUserId() === userId || this.loadingUserId === userId) return;

    const requestVersion = ++this.requestVersion;
    this.loadingUserId = userId;
    this.overrides.clear();
    this.favoriteIds.set(new Set());
    this.booksApi.listFavorites().subscribe({
      next: (books) => {
        if (requestVersion !== this.requestVersion) return;
        const ids = new Set(books.map((book) => book.id));
        for (const [bookId, isFavorited] of this.overrides) {
          if (isFavorited) ids.add(bookId);
          else ids.delete(bookId);
        }
        this.favoriteIds.set(ids);
        this.loadedUserId.set(userId);
        this.loadingUserId = null;
      },
      error: () => {
        if (requestVersion !== this.requestVersion) return;
        this.loadingUserId = null;
      },
    });
  }

  clear(): void {
    if (
      this.loadedUserId() === null &&
      this.loadingUserId === null &&
      this.favoriteIds().size === 0
    ) {
      return;
    }
    this.requestVersion += 1;
    this.loadedUserId.set(null);
    this.loadingUserId = null;
    this.overrides.clear();
    this.favoriteIds.set(new Set());
  }

  isLoadedFor(userId: number): boolean {
    return this.loadedUserId() === userId;
  }

  hasOverride(bookId: number): boolean {
    return this.overrides.has(bookId);
  }

  isFavorite(bookId: number): boolean {
    return this.favoriteIds().has(bookId);
  }

  setFavorite(bookId: number, isFavorited: boolean): void {
    this.overrides.set(bookId, isFavorited);
    this.favoriteIds.update((current) => {
      const next = new Set(current);
      if (isFavorited) next.add(bookId);
      else next.delete(bookId);
      return next;
    });
  }
}
