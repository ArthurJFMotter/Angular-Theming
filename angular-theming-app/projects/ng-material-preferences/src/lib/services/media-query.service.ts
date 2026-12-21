import { Injectable, signal, WritableSignal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class MediaQueryService {
  readonly prefersDark = signal<boolean>(false);
  readonly prefersHighContrast = signal<boolean>(false);
  readonly prefersReducedMotion = signal<boolean>(false);

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      this.initListeners();
    }
  }

  private initListeners(): void {
    // Some DOM environments have a `window` but no `matchMedia` (jsdom before v29, which is
    // Angular 21's default test environment, and some webviews). Keep the defaults (false)
    // instead of throwing while the facade is being constructed.
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    this.track('(prefers-color-scheme: dark)', this.prefersDark);
    this.track('(prefers-contrast: more)', this.prefersHighContrast);
    this.track('(prefers-reduced-motion: reduce)', this.prefersReducedMotion);
  }

  private track(query: string, target: WritableSignal<boolean>): void {
    const list = window.matchMedia(query);
    target.set(list.matches);
    list.addEventListener?.('change', (event) => target.set(event.matches));
  }
}