import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { ArrowLeft, LucideAngularModule } from 'lucide-angular';
import { filter } from 'rxjs';

/** One application-wide back control, hidden on the landing page. */
@Component({
  selector: 'app-page-back-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule],
  template: `
    @if (visible()) {
      <button type="button" class="page-back-button" (click)="goBack()">
        <lucide-icon [img]="ArrowLeftIcon" [size]="17" aria-hidden="true" />
        <span>Back</span>
      </button>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .page-back-button {
        position: fixed;
        z-index: 45;
        top: calc(var(--header-h) + 1rem);
        left: clamp(0.75rem, 2.5vw, 2.25rem);
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.65rem 0.9rem;
        border: 1px solid color-mix(in srgb, var(--border) 80%, transparent);
        border-radius: 999px;
        background: color-mix(in srgb, var(--surface) 92%, transparent);
        box-shadow: 0 8px 24px rgba(28, 24, 34, 0.12);
        color: var(--color-fg);
        font: 700 0.72rem Inter, sans-serif;
        cursor: pointer;
        backdrop-filter: blur(12px);
        transition: transform 160ms ease, box-shadow 160ms ease;
      }

      .page-back-button:hover {
        box-shadow: 0 12px 28px rgba(28, 24, 34, 0.17);
        transform: translateY(-2px);
      }

      @media (max-width: 900px) {
        .page-back-button {
          position: relative;
          top: auto;
          left: auto;
          margin: 0.75rem 0 0 clamp(0.75rem, 2.5vw, 2.25rem);
        }
      }
    `,
  ],
})
export class PageBackButtonComponent {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);
  private routeStack: string[] = [];
  private restoringHistory = false;

  protected readonly ArrowLeftIcon = ArrowLeft;
  protected readonly visible = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        const url = event.urlAfterRedirects;
        this.visible.set(this.pathFrom(url) !== '/');

        if (this.restoringHistory) {
          this.restoringHistory = false;
          return;
        }
        if (this.routeStack.at(-1) !== url) {
          this.routeStack.push(url);
        }
      });
  }

  goBack(): void {
    if (this.routeStack.length > 1) {
      this.routeStack.pop();
      this.restoringHistory = true;
      this.location.back();
      return;
    }

    this.routeStack = ['/'];
    this.restoringHistory = true;
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }

  private pathFrom(url: string): string {
    return url.split(/[?#]/, 1)[0] || '/';
  }
}
