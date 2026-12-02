import { Injectable, inject, signal } from '@angular/core';
import { PreferencesService } from 'ng-material-preferences';

@Injectable({ providedIn: 'root' })
export class ScrollService {
  private readonly prefs = inject(PreferencesService);
  private readonly _container = signal<HTMLElement | null>(null);

  /** The element that actually scrolls the page. */
  readonly container = this._container.asReadonly();

  register(el: HTMLElement): void {
    this._container.set(el);
  }
  unregister(el: HTMLElement): void {
    if (this._container() === el) this._container.set(null);
  }

  toTop(behavior: ScrollBehavior = this.prefs.scrollBehavior()): void {
    (this.container() ?? window).scrollTo({ top: 0, behavior });
  }

  /** Scrolls to the element; resolves once scrolling has settled. */
  toElement(id: string): Promise<void> {
    const el = document.getElementById(id);
    if (!el) return Promise.resolve();

    const behavior = this.prefs.scrollBehavior();
    const container = this.container();
    if (!container) {
      el.scrollIntoView({ block: 'start', behavior }); // fallback if nothing is registered
      return Promise.resolve();
    }

    // Honors the section's CSS `scroll-margin-top`, which sits under the sticky navbar + nav.
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const top =
      el.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      margin;
    const max = container.scrollHeight - container.clientHeight;
    const destination = Math.min(Math.max(top, 0), max);

    container.scrollTo({ top: destination, behavior });

    if (
      behavior === 'instant' ||
      Math.abs(container.scrollTop - destination) <= 1
    ) {
      return Promise.resolve();
    }
    return this.whenSettled(container, destination);
  }

  /** Resolves after the target has been quiet for 150 ms (also when nothing needed to scroll). */
  private whenSettled(
    container: HTMLElement,
    destination: number,
  ): Promise<void> {
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout>;
      const finish = () => {
        clearTimeout(timer);
        container.removeEventListener('scroll', onScroll);
        resolve();
      };
      const onScroll = () => {
        clearTimeout(timer);
        if (Math.abs(container.scrollTop - destination) <= 1) return finish();
        timer = setTimeout(finish, 150);
      };
      container.addEventListener('scroll', onScroll, { passive: true });
      timer = setTimeout(finish, 500); // grace period for a slow start
    });
  }
}
