import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  inject,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { environment } from '@env/environment';
import { selectIsDark } from '@store/theme/theme.selectors';

/** Minimal typing for the Google Identity Services global we use. */
interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (config: Record<string, unknown>) => void;
      renderButton: (
        parent: HTMLElement,
        options: Record<string, unknown>,
      ) => void;
    };
  };
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';

/**
 * Google Sign-In button using Google Identity Services (GIS) directly — no
 * extra dependency. Loads the GIS script once, renders the official button, and
 * forwards the returned ID token to the parent. Renders a helpful placeholder
 * when the client id is not configured.
 */
@Component({
  selector: 'app-google-login-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (clientId) {
      <div #gsiContainer class="gsi"></div>
    } @else {
      <p class="notice">Google sign-in is not configured yet.</p>
    }
  `,
  styles: `
    .gsi {
      display: flex;
      justify-content: center;
    }
    .notice {
      font-size: 0.82rem;
      color: var(--text-muted);
      text-align: center;
    }
  `,
})
export class GoogleLoginButtonComponent implements AfterViewInit {
  /** Emits the Google ID token for backend verification. */
  readonly credential = output<string>();

  protected readonly clientId = environment.googleClientId;

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly store = inject(Store);
  private readonly isDark = toSignal(this.store.select(selectIsDark), {
    initialValue: false,
  });
  private readonly container =
    viewChild<ElementRef<HTMLDivElement>>('gsiContainer');

  ngAfterViewInit(): void {
    if (!this.clientId || !this.isBrowser) {
      return;
    }
    this.loadScript()
      .then(() => this.renderButton())
      .catch(() => {
        /* Network/script error is non-fatal; email login still works. */
      });
  }

  private loadScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (document.getElementById('gsi-script')) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.id = 'gsi-script';
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Google script'));
      document.head.appendChild(script);
    });
  }

  private renderButton(): void {
    const google = (window as unknown as { google?: GoogleIdentity }).google;
    const host = this.container()?.nativeElement;
    if (!google || !host) {
      return;
    }
    google.accounts.id.initialize({
      client_id: this.clientId,
      callback: (response: { credential?: string }) => {
        if (response.credential) {
          this.credential.emit(response.credential);
        }
      },
    });
    host.innerHTML = '';
    google.accounts.id.renderButton(host, {
      theme: this.isDark() ? 'filled_black' : 'outline',
      size: 'large',
      shape: 'pill',
      text: 'continue_with',
      width: 320,
    });
  }
}
