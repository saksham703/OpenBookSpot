import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ArrowLeft, BookOpen, Clock, LucideAngularModule, Zap } from 'lucide-angular';
import { RevealDirective } from '@shared/directives/reveal.directive';

interface ReadingTier {
  title: string;
  tagline: string;
  pageRange: string;
  timeEstimate: string;
  icon: typeof BookOpen;
  gradient: string;
  pagesMin?: number;
  pagesMax?: number;
}

/**
 * Reading Time page — browse books by how long they take to read.
 * Each tier navigates to the catalogue pre-filtered by a page-count range.
 */
@Component({
  selector: 'app-reading-time',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule, RevealDirective],
  templateUrl: './reading-time.component.html',
  styleUrl: './reading-time.component.scss',
})
export class ReadingTimeComponent {
  private readonly router = inject(Router);

  protected readonly ArrowLeftIcon = ArrowLeft;

  protected readonly tiers: readonly ReadingTier[] = [
    {
      title: 'Quick Reads',
      tagline: 'Perfect for a coffee break or a short commute.',
      pageRange: 'Under 80 pages',
      timeEstimate: '~1–2 hours',
      icon: Zap,
      gradient: 'linear-gradient(135deg,#d97706,#fbbf24)',
      pagesMax: 80,
    },
    {
      title: 'Weekend Reads',
      tagline: 'Pick up Friday, finish Sunday — ideal for a relaxed weekend.',
      pageRange: '80–250 pages',
      timeEstimate: '~4–8 hours',
      icon: Clock,
      gradient: 'linear-gradient(135deg,#0e7490,#22d3ee)',
      pagesMin: 80,
      pagesMax: 250,
    },
    {
      title: 'Week Reads',
      tagline: 'A chapter a night keeps the plot going all week long.',
      pageRange: '250–450 pages',
      timeEstimate: '~10–16 hours',
      icon: BookOpen,
      gradient: 'linear-gradient(135deg,#7c3aed,#a855f7)',
      pagesMin: 250,
      pagesMax: 450,
    },
    {
      title: 'Month Reads',
      tagline: 'Rich, deep stories worth savouring over several weeks.',
      pageRange: '450–700 pages',
      timeEstimate: '~18–28 hours',
      icon: BookOpen,
      gradient: 'linear-gradient(135deg,#be185d,#f472b6)',
      pagesMin: 450,
      pagesMax: 700,
    },
    {
      title: 'Epic Reads',
      tagline: 'Grand adventures and worlds you will not want to leave.',
      pageRange: '700+ pages',
      timeEstimate: '30+ hours',
      icon: BookOpen,
      gradient: 'linear-gradient(135deg,#1e1b4b,#4c1d95)',
      pagesMin: 700,
    },
  ];

  /** Navigate to the catalogue filtered by this page-count range. */
  protected browse(tier: ReadingTier): void {
    const params: Record<string, number> = {};
    if (tier.pagesMin !== undefined) params['pages_min'] = tier.pagesMin;
    if (tier.pagesMax !== undefined) params['pages_max'] = tier.pagesMax;
    void this.router.navigate(['/books'], { queryParams: params });
  }
}
