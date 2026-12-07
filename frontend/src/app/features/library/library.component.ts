import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookCheck, BookHeart, BookOpen, Check, ChevronRight, Library, MoreHorizontal, Plus, Search, Target, Trash2 } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

import { LibraryApiService, type LibraryEntry, type ReadingStatus } from '@core/api/library-api.service';
import { NotificationService } from '@core/services/notification.service';

interface ShelfOption {
  id: 'all' | ReadingStatus;
  label: string;
  description: string;
}

/** Responsive personal library with animated shelves and reading-status controls. */
@Component({
  selector: 'app-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './library.component.html',
  styleUrl: './library.component.scss',
})
export class LibraryComponent {
  private readonly libraryApi = inject(LibraryApiService);
  private readonly notifications = inject(NotificationService);

  protected readonly BookCheckIcon = BookCheck;
  protected readonly BookHeartIcon = BookHeart;
  protected readonly BookOpenIcon = BookOpen;
  protected readonly CheckIcon = Check;
  protected readonly ChevronRightIcon = ChevronRight;
  protected readonly LibraryIcon = Library;
  protected readonly MoreIcon = MoreHorizontal;
  protected readonly PlusIcon = Plus;
  protected readonly SearchIcon = Search;
  protected readonly TargetIcon = Target;
  protected readonly TrashIcon = Trash2;

  protected readonly entries = signal<LibraryEntry[]>([]);
  protected readonly activeShelf = signal<ShelfOption['id']>('all');
  protected readonly search = signal('');
  protected readonly loading = signal(true);
  protected readonly savingIds = signal(new Set<number>());
  protected readonly error = signal<string | null>(null);

  protected readonly shelves: ShelfOption[] = [
    { id: 'all', label: 'All books', description: 'Your complete reading world' },
    { id: 'want_to_read', label: 'Want to read', description: 'Stories waiting for their moment' },
    { id: 'reading', label: 'Reading now', description: 'Books currently open' },
    { id: 'finished', label: 'Finished', description: 'Stories you have carried with you' },
  ];

  protected readonly counts = computed(() => ({
    all: this.entries().length,
    want_to_read: this.entries().filter((entry) => entry.status === 'want_to_read').length,
    reading: this.entries().filter((entry) => entry.status === 'reading').length,
    finished: this.entries().filter((entry) => entry.status === 'finished').length,
  }));
  protected readonly filteredEntries = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.entries().filter((entry) => {
      const matchesShelf = this.activeShelf() === 'all' || entry.status === this.activeShelf();
      const matchesSearch = !query || `${entry.book.title} ${entry.book.author ?? ''}`.toLocaleLowerCase().includes(query);
      return matchesShelf && matchesSearch;
    });
  });
  protected readonly activeLabel = computed(() => this.shelves.find((shelf) => shelf.id === this.activeShelf())?.label ?? 'All books');
  protected readonly finishedPercent = computed(() => this.entries().length ? Math.round(this.counts().finished / this.entries().length * 100) : 0);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.libraryApi.list().subscribe({
      next: (entries) => {
        this.entries.set(entries);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Your library could not be loaded right now.');
        this.loading.set(false);
      },
    });
  }

  selectShelf(shelf: ShelfOption['id']): void {
    this.activeShelf.set(shelf);
  }

  move(entry: LibraryEntry, status: ReadingStatus): void {
    if (entry.status === status) return;
    this.setSaving(entry.book.id, true);
    this.libraryApi.update(entry.book.id, { status }).subscribe({
      next: (updated) => {
        this.entries.update((items) => items.map((item) => item.book.id === updated.book.id ? updated : item));
        this.setSaving(entry.book.id, false);
        this.notifications.success(`Moved to ${this.statusLabel(status)}.`);
      },
      error: () => this.setSaving(entry.book.id, false),
    });
  }

  remove(entry: LibraryEntry): void {
    this.setSaving(entry.book.id, true);
    this.libraryApi.remove(entry.book.id).subscribe({
      next: () => {
        this.entries.update((items) => items.filter((item) => item.book.id !== entry.book.id));
        this.setSaving(entry.book.id, false);
        this.notifications.success('Book removed from your library.');
      },
      error: () => this.setSaving(entry.book.id, false),
    });
  }

  animationDelay(index: number): number {
    return Math.min(index * 45, 300);
  }

  isSaving(bookId: number): boolean {
    return this.savingIds().has(bookId);
  }

  statusLabel(status: ReadingStatus): string {
    return status === 'want_to_read' ? 'Want to read' : status === 'reading' ? 'Reading' : 'Finished';
  }

  private setSaving(bookId: number, saving: boolean): void {
    this.savingIds.update((ids) => {
      const next = new Set(ids);
      saving ? next.add(bookId) : next.delete(bookId);
      return next;
    });
  }
}
