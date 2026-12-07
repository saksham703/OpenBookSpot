import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, BookOpen, BrainCircuit, Compass, RefreshCw, Sparkles } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

import { RecommendationsApiService, type BookRecommendation } from '@core/api/recommendations-api.service';

/** Personalized, explainable discovery recommendations. */
@Component({
  selector: 'app-recommendations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './recommendations.component.html',
  styleUrl: './recommendations.component.scss',
})
export class RecommendationsComponent {
  private readonly recommendationsApi = inject(RecommendationsApiService);

  protected readonly ArrowRightIcon = ArrowRight;
  protected readonly BookOpenIcon = BookOpen;
  protected readonly BrainCircuitIcon = BrainCircuit;
  protected readonly CompassIcon = Compass;
  protected readonly RefreshIcon = RefreshCw;
  protected readonly SparklesIcon = Sparkles;
  protected readonly recommendations = signal<BookRecommendation[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly hasRecommendations = computed(() => this.recommendations().length > 0);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.recommendationsApi.forReader().subscribe({
      next: (response) => {
        this.recommendations.set(response.items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Your recommendations could not be prepared.');
        this.loading.set(false);
      },
    });
  }

  confidence(score: number): number {
    return Math.max(0, Math.min(100, Math.round(score * 100)));
  }
}
