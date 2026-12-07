import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Library,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  LucideAngularModule,
} from 'lucide-angular';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

import {
  AdminApiService,
  type AdminOverview,
  type AdminUser,
} from '@core/api/admin-api.service';
import { NotificationService } from '@core/services/notification.service';
import { selectCurrentUser } from '@store/auth/auth.selectors';

type RoleFilter = 'user' | 'admin' | '';
type ActiveFilter = 'true' | 'false' | '';

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, LucideAngularModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent {
  private readonly adminApi = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notifications = inject(NotificationService);
  private readonly store = inject(Store);
  private readonly searchChanges = new Subject<string>();
  private usersRequest = 0;

  protected readonly ActivityIcon = Activity;
  protected readonly BookOpenIcon = BookOpen;
  protected readonly ChevronLeftIcon = ChevronLeft;
  protected readonly ChevronRightIcon = ChevronRight;
  protected readonly LibraryIcon = Library;
  protected readonly RefreshIcon = RefreshCw;
  protected readonly SearchIcon = Search;
  protected readonly ShieldIcon = ShieldCheck;
  protected readonly UserCheckIcon = UserCheck;
  protected readonly UsersIcon = Users;
  protected readonly UserXIcon = UserX;

  protected readonly overview = signal<AdminOverview | null>(null);
  protected readonly overviewLoading = signal(true);
  protected readonly overviewError = signal<string | null>(null);
  protected readonly users = signal<AdminUser[]>([]);
  protected readonly usersLoading = signal(true);
  protected readonly usersError = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly roleFilter = signal<RoleFilter>('');
  protected readonly activeFilter = signal<ActiveFilter>('');
  protected readonly page = signal(1);
  protected readonly pageSize = 20;
  protected readonly total = signal(0);
  protected readonly pages = signal(0);
  protected readonly savingIds = signal(new Set<number>());
  protected readonly currentUser = toSignal(this.store.select(selectCurrentUser), {
    initialValue: null,
  });
  protected readonly rangeStart = computed(() =>
    this.total() ? (this.page() - 1) * this.pageSize + 1 : 0,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.page() * this.pageSize, this.total()),
  );

  constructor() {
    this.searchChanges
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadUsers());

    this.loadOverview();
    this.loadUsers();
  }

  loadOverview(): void {
    this.overviewLoading.set(true);
    this.overviewError.set(null);
    this.adminApi
      .overview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (overview) => {
          this.overview.set(overview);
          this.overviewLoading.set(false);
        },
        error: () => {
          this.overviewError.set('Dashboard totals could not be loaded.');
          this.overviewLoading.set(false);
        },
      });
  }

  loadUsers(): void {
    const request = ++this.usersRequest;
    this.usersLoading.set(true);
    this.usersError.set(null);
    this.adminApi
      .users({
        page: this.page(),
        pageSize: this.pageSize,
        search: this.search().trim() || undefined,
        role: this.roleFilter(),
        isActive: this.activeFilter(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (request !== this.usersRequest) return;
          this.users.set(response.items);
          this.total.set(response.total);
          this.page.set(response.page);
          this.pages.set(response.pages);
          this.usersLoading.set(false);
        },
        error: () => {
          if (request !== this.usersRequest) return;
          this.usersError.set('Users could not be loaded right now.');
          this.usersLoading.set(false);
        },
      });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.searchChanges.next(value.trim());
  }

  setRoleFilter(value: string): void {
    this.roleFilter.set(value as RoleFilter);
    this.page.set(1);
    this.loadUsers();
  }

  setActiveFilter(value: string): void {
    this.activeFilter.set(value as ActiveFilter);
    this.page.set(1);
    this.loadUsers();
  }

  changeRole(user: AdminUser, select: HTMLSelectElement): void {
    const role = select.value as 'user' | 'admin';
    if (role === user.role) return;
    if (!window.confirm(`Change ${user.name || user.email} to the ${role} role?`)) {
      select.value = user.role;
      return;
    }

    this.updateUser(
      user,
      { role },
      `Role changed to ${role}.`,
      () => (select.value = user.role),
    );
  }

  toggleActive(user: AdminUser): void {
    const nextState = !user.is_active;
    const action = nextState ? 're-enable' : 'disable';
    if (!window.confirm(`${action === 'disable' ? 'Disable' : 'Re-enable'} ${user.name || user.email}?`)) {
      return;
    }

    this.updateUser(
      user,
      { is_active: nextState },
      nextState ? 'Account re-enabled.' : 'Account disabled.',
    );
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.pages() || page === this.page()) return;
    this.page.set(page);
    this.loadUsers();
  }

  isSaving(userId: number): boolean {
    return this.savingIds().has(userId);
  }

  isSelf(user: AdminUser): boolean {
    return user.id === this.currentUser()?.id;
  }

  activityTotal(user: AdminUser): number {
    return (
      user.library_count +
      user.favorite_count +
      user.review_count +
      user.shelf_count +
      user.goal_count
    );
  }

  compactNumber(value: number): string {
    return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(
      value,
    );
  }

  private updateUser(
    user: AdminUser,
    update: Partial<Pick<AdminUser, 'role' | 'is_active'>>,
    successMessage: string,
    onError?: () => void,
  ): void {
    this.setSaving(user.id, true);
    this.adminApi
      .updateUser(user.id, update)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.users.update((items) =>
            items.map((item) => (item.id === user.id ? { ...item, ...updated } : item)),
          );
          this.setSaving(user.id, false);
          this.notifications.success(successMessage);
          this.loadOverview();
        },
        error: () => {
          this.setSaving(user.id, false);
          onError?.();
        },
      });
  }

  private setSaving(userId: number, saving: boolean): void {
    this.savingIds.update((ids) => {
      const next = new Set(ids);
      if (saving) next.add(userId);
      else next.delete(userId);
      return next;
    });
  }
}
