import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookCheck, BookOpen, CalendarDays, Flame, Pencil, Save, Target } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

import { ReadingGoalsApiService, type ReadingDashboard } from '@core/api/reading-goals-api.service';
import { NotificationService } from '@core/services/notification.service';

/** Annual reading challenge with progress analytics and editable goals. */
@Component({
  selector: 'app-reading-goals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './reading-goals.component.html',
  styleUrl: './reading-goals.component.scss',
})
export class ReadingGoalsComponent {
  private readonly goalsApi = inject(ReadingGoalsApiService);
  private readonly notifications = inject(NotificationService);

  protected readonly BookCheckIcon = BookCheck;
  protected readonly BookOpenIcon = BookOpen;
  protected readonly CalendarIcon = CalendarDays;
  protected readonly FlameIcon = Flame;
  protected readonly PencilIcon = Pencil;
  protected readonly SaveIcon = Save;
  protected readonly TargetIcon = Target;
  protected readonly goal = signal<ReadingDashboard | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly editing = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly targetBooks = signal(24);
  protected readonly year = new Date().getFullYear();
  protected readonly bookProgress = computed(() => this.goal()?.progress_percent ?? 0);
  protected readonly completedPercent = computed(() => Math.round(this.bookProgress()));
  protected readonly statusMessage = computed(() => {
    const progress = this.completedPercent();
    if (progress >= 100) return 'Goal complete — every page counted.';
    if (progress >= 70) return 'The finish line is in sight.';
    if (progress >= 35) return 'A steady rhythm is taking shape.';
    return 'Every chapter is a beginning.';
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.goalsApi.get(this.year).subscribe({
      next: (goal) => {
        this.goal.set(goal);
        this.targetBooks.set(goal.target_books);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Your reading goals could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  edit(): void {
    this.editing.set(true);
  }

  save(): void {
    const targetBooks = Math.max(1, Math.round(this.targetBooks()));
    this.saving.set(true);
    this.goalsApi.save(this.year, targetBooks).subscribe({
      next: () => {
        this.editing.set(false);
        this.saving.set(false);
        this.load();
        this.notifications.success('Your reading goals have been updated.');
      },
      error: () => this.saving.set(false),
    });
  }

  cancel(): void {
    const goal = this.goal();
    if (goal) this.targetBooks.set(goal.target_books);
    this.editing.set(false);
  }
}
