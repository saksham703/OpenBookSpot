import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookOpen, Check, ChevronRight, FolderHeart, LayoutGrid, Lock, Pencil, Plus, Save, Trash2, X } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

import { ShelvesApiService, type CustomShelf, type ShelfInput } from '@core/api/shelves-api.service';
import { NotificationService } from '@core/services/notification.service';

/** Custom collection workspace with create, edit, and membership management. */
@Component({
  selector: 'app-shelves',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './shelves.component.html',
  styleUrl: './shelves.component.scss',
})
export class ShelvesComponent {
  private readonly shelvesApi = inject(ShelvesApiService);
  private readonly notifications = inject(NotificationService);

  protected readonly BookOpenIcon = BookOpen;
  protected readonly CheckIcon = Check;
  protected readonly ChevronRightIcon = ChevronRight;
  protected readonly FolderHeartIcon = FolderHeart;
  protected readonly GridIcon = LayoutGrid;
  protected readonly LockIcon = Lock;
  protected readonly PencilIcon = Pencil;
  protected readonly PlusIcon = Plus;
  protected readonly SaveIcon = Save;
  protected readonly TrashIcon = Trash2;
  protected readonly XIcon = X;

  protected readonly shelves = signal<CustomShelf[]>([]);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editorOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly color = signal('#7257e8');
  protected readonly selectedShelf = computed(() => this.shelves().find((shelf) => shelf.id === this.selectedId()) ?? this.shelves()[0] ?? null);
  protected readonly canSave = computed(() => this.name().trim().length >= 2 && !this.saving());
  protected readonly colorOptions = ['#7257e8', '#de6b48', '#268f82', '#d44f78', '#3978c2', '#b17a24'];

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.shelvesApi.list().subscribe({
      next: (shelves) => {
        this.shelves.set(shelves);
        if (shelves.length && !shelves.some((shelf) => shelf.id === this.selectedId())) this.selectedId.set(shelves[0].id);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Your collections could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  selectShelf(id: number): void {
    this.selectedId.set(id);
  }

  openCreate(): void {
    this.editingId.set(null);
    this.name.set('');
    this.description.set('');
    this.color.set('#7257e8');
    this.editorOpen.set(true);
  }

  openEdit(shelf: CustomShelf): void {
    this.editingId.set(shelf.id);
    this.name.set(shelf.name);
    this.description.set(shelf.description ?? '');
    this.color.set(shelf.color);
    this.editorOpen.set(true);
  }

  closeEditor(): void {
    if (!this.saving()) this.editorOpen.set(false);
  }

  saveShelf(): void {
    if (!this.canSave()) return;
    const input: ShelfInput = { name: this.name().trim(), description: this.description().trim() || undefined, color: this.color() };
    this.saving.set(true);
    const request = this.editingId() === null
      ? this.shelvesApi.create(input)
      : this.shelvesApi.update(this.editingId()!, input);
    request.subscribe({
      next: (saved) => {
        this.shelves.update((items) => {
          const exists = items.some((item) => item.id === saved.id);
          return exists ? items.map((item) => item.id === saved.id ? saved : item) : [...items, saved];
        });
        this.selectedId.set(saved.id);
        this.saving.set(false);
        this.editorOpen.set(false);
        this.notifications.success(this.editingId() === null ? 'Collection created.' : 'Collection updated.');
      },
      error: () => this.saving.set(false),
    });
  }

  deleteShelf(shelf: CustomShelf): void {
    if (!window.confirm(`Delete “${shelf.name}”? The books themselves will not be removed from your library.`)) return;
    this.shelvesApi.remove(shelf.id).subscribe({
      next: () => {
        this.shelves.update((items) => items.filter((item) => item.id !== shelf.id));
        this.selectedId.set(this.shelves()[0]?.id ?? null);
        this.notifications.success('Collection deleted.');
      },
    });
  }

  removeBook(shelf: CustomShelf, bookId: number): void {
    this.shelvesApi.removeBook(shelf.id, bookId).subscribe({
      next: () => this.shelves.update((items) => items.map((item) => item.id === shelf.id ? { ...item, book_count: Math.max(0, item.book_count - 1), books: item.books.filter((book) => book.id !== bookId) } : item)),
    });
  }
}
