import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  ArrowLeft,
  Atom,
  BookOpen,
  Clock,
  Compass,
  Eye,
  Heart,
  Leaf,
  Lightbulb,
  LucideAngularModule,
  Palette,
  Rocket,
  Star,
  TrendingUp,
  Users,
} from 'lucide-angular';
import { RevealDirective } from '@shared/directives/reveal.directive';

interface GenreItem {
  label: string;
  keyword: string;
  icon: typeof BookOpen;
  gradient: string;
  description: string;
}

/**
 * Genre browse page — displays a full grid of genre tiles. Clicking any tile
 * navigates to the book catalogue pre-filtered by that genre keyword.
 */
@Component({
  selector: 'app-genres',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule, RevealDirective],
  templateUrl: './genres.component.html',
  styleUrl: './genres.component.scss',
})
export class GenresComponent {
  private readonly router = inject(Router);

  protected readonly ArrowLeftIcon = ArrowLeft;

  protected readonly genres: readonly GenreItem[] = [
    { label: 'Fiction',    keyword: 'fiction',         icon: BookOpen,   gradient: 'linear-gradient(135deg,#7c3aed,#a855f7)', description: 'Novels, short stories & literary classics' },
    { label: 'Romance',    keyword: 'romance',         icon: Heart,      gradient: 'linear-gradient(135deg,#f43f5e,#fb7185)', description: 'Love stories and heartfelt journeys' },
    { label: 'Sci-Fi',     keyword: 'science fiction', icon: Rocket,     gradient: 'linear-gradient(135deg,#2563eb,#38bdf8)', description: 'Space, technology, and imagined futures' },
    { label: 'Mystery',    keyword: 'mystery',         icon: Eye,        gradient: 'linear-gradient(135deg,#d97706,#fbbf24)', description: 'Whodunits, thrillers & crime fiction' },
    { label: 'History',    keyword: 'history',         icon: Clock,      gradient: 'linear-gradient(135deg,#92400e,#d97706)', description: 'World events, eras, and civilisations' },
    { label: 'Biography',  keyword: 'biography',       icon: Users,      gradient: 'linear-gradient(135deg,#0f766e,#34d399)', description: 'Life stories and memoirs' },
    { label: 'Science',    keyword: 'science',         icon: Atom,       gradient: 'linear-gradient(135deg,#0e7490,#22d3ee)', description: 'Physics, biology, nature & discovery' },
    { label: 'Philosophy', keyword: 'philosophy',      icon: Lightbulb,  gradient: 'linear-gradient(135deg,#4338ca,#818cf8)', description: 'Ethics, logic, existence & meaning' },
    { label: 'Art',        keyword: 'art',             icon: Palette,    gradient: 'linear-gradient(135deg,#be185d,#f472b6)', description: 'Painting, design, music & culture' },
    { label: 'Religion',   keyword: 'religion',        icon: Star,       gradient: 'linear-gradient(135deg,#b45309,#fcd34d)', description: 'Theology, spirituality & world faiths' },
    { label: 'Nature',     keyword: 'nature',          icon: Leaf,       gradient: 'linear-gradient(135deg,#15803d,#4ade80)', description: 'Wildlife, ecology & the natural world' },
    { label: 'Adventure',  keyword: 'adventure',       icon: Compass,    gradient: 'linear-gradient(135deg,#c2410c,#fb923c)', description: 'Travel, exploration & outdoor journeys' },
    { label: 'Business',   keyword: 'business',        icon: TrendingUp, gradient: 'linear-gradient(135deg,#1e3a5f,#3b82f6)', description: 'Economics, management & entrepreneurship' },
  ];

  /** Navigate to the book catalogue filtered by a genre keyword. */
  protected browse(keyword: string): void {
    void this.router.navigate(['/books'], { queryParams: { q: keyword } });
  }
}
