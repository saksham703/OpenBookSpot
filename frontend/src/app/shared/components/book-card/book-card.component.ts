import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookOpen, Download, Eye, LucideAngularModule } from 'lucide-angular';
import type { Book } from '@core/models';
import { RevealDirective } from '@shared/directives/reveal.directive';
import { FavoriteButtonComponent } from '@shared/components/favorite-button/favorite-button.component';

/**
 * Animated book card used across the catalogue and home page. Includes a
 * graceful cover fallback, hover lift, and availability badges. The whole card
 * is a single accessible link to the book detail page.
 */
@Component({
  selector: 'app-book-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    LucideAngularModule,
    RevealDirective,
    FavoriteButtonComponent,
  ],
  templateUrl: './book-card.component.html',
  styleUrl: './book-card.component.scss',
})
export class BookCardComponent {
  readonly book = input.required<Book>();
  readonly index = input(0);
  readonly initialFavorited = input(false);
  readonly favoriteChanged = output<boolean>();

  protected readonly BookOpenIcon = BookOpen;
  protected readonly DownloadIcon = Download;
  protected readonly EyeIcon = Eye;

  protected readonly title = computed(() => this.book().title || 'Untitled');
  protected readonly author = computed(
    () => this.book().author || 'Unknown author',
  );
  protected readonly revealDelay = computed(() =>
    Math.min(this.index() * 40, 400),
  );

  /**
   * Upgrades the stored cover URL to the large (-L) size for maximum quality.
   * Open Library serves three sizes via suffix: -S (~5 KB), -M (~15 KB), -L (~80 KB).
   * Images stay lazy-loaded (see template) so the larger size is only fetched
   * when a card scrolls into view.
   */
  protected readonly coverSrc = computed(() => {
    const url = this.book().cover_url;
    if (!url) return null;
    return this.withCoverSize(url, 'L');
  });

  protected readonly coverSrcSet = computed(() => {
    const url = this.book().cover_url;
    if (!url) return null;
    return `${this.withCoverSize(url, 'M')} 180w, ${this.withCoverSize(url, 'L')} 300w`;
  });

  private withCoverSize(url: string, size: 'M' | 'L'): string {
    return url.replace(/-[SML](\.jpg)([?#].*)?$/i, `-${size}$1$2`);
  }
}
