import { TestBed } from '@angular/core/testing';
import { MediaQueryService } from './media-query.service';

describe('MediaQueryService', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('does not throw and keeps the defaults when matchMedia is unavailable (jsdom < 29)', () => {
    (window as any).matchMedia = undefined;

    const service = TestBed.inject(MediaQueryService);

    expect(service.prefersDark()).toBeFalse();
    expect(service.prefersHighContrast()).toBeFalse();
    expect(service.prefersReducedMotion()).toBeFalse();
  });

  it('reads the initial values and follows later changes', () => {
    const listeners: Record<string, (event: { matches: boolean }) => void> = {};
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
        listeners[query] = listener;
      },
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;

    const service = TestBed.inject(MediaQueryService);

    expect(service.prefersReducedMotion()).toBeTrue();
    expect(service.prefersDark()).toBeFalse();

    listeners['(prefers-color-scheme: dark)']({ matches: true });
    expect(service.prefersDark()).toBeTrue();

    listeners['(prefers-reduced-motion: reduce)']({ matches: false });
    expect(service.prefersReducedMotion()).toBeFalse();
  });
});