import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { MatDividerModule } from '@angular/material/divider';
import { SandboxSection } from '../../models/sandbox.model';

/**
 * Renders a list of sandbox sections and reports which one is in view.
 * Used for both the Elements and the Layouts views.
 */
@Component({
  selector: 'app-sandbox-view',
  standalone: true,
  imports: [NgComponentOutlet, MatDividerModule],
  templateUrl: './sandbox-view.component.html',
  styleUrl: './sandbox-view.component.scss',
})
export class SandboxViewComponent {
  readonly sections = input.required<SandboxSection[]>();
  readonly sectionScrolled = output<string>();

  private readonly targets = viewChildren<ElementRef<HTMLElement>>('spyTarget');
  private readonly intersecting = new Set<string>();
  private atBottom = false;
  private lastEmitted: string | null = null;

  private readonly observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => this.onIntersect(entries), {
          rootMargin: '-10% 0px -70% 0px',
        });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      const elements = this.targets().map((t) => t.nativeElement);
      this.observer?.disconnect();
      this.intersecting.clear();
      this.lastEmitted = null; // the parent may have reset the active id (mode switch)
      elements.forEach((el) => this.observer?.observe(el));
    });

    const onScroll = (event: Event) => {
      const target = event.target;
      const scroller =
        target === document
          ? document.scrollingElement
          : target instanceof HTMLElement &&
              target.contains(this.host.nativeElement)
            ? target
            : null; // some unrelated inner scroller (select panel, code block...)
      if (!scroller) return;

      const scrollable = scroller.scrollHeight > scroller.clientHeight + 1;
      const bottom =
        scrollable &&
        Math.ceil(scroller.scrollTop + scroller.clientHeight) >=
          scroller.scrollHeight - 2;

      if (bottom !== this.atBottom) {
        this.atBottom = bottom;
        this.emitActive();
      }
    };

    document.addEventListener('scroll', onScroll, {
      capture: true,
      passive: true,
    });

    inject(DestroyRef).onDestroy(() => {
      this.observer?.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
    });
  }

  private onIntersect(entries: IntersectionObserverEntry[]): void {
    for (const e of entries) {
      if (e.isIntersecting) this.intersecting.add(e.target.id);
      else this.intersecting.delete(e.target.id);
    }
    const entered = entries
      .filter((e) => e.isIntersecting)
      .map((e) => e.target.id);
    this.emitActive(entered.at(-1));
  }

  private emitActive(entered?: string): void {
    const list = this.sections();
    if (!list.length) return;

    const id = this.atBottom
      ? list[list.length - 1].id // bottom of the page always wins
      : (entered ?? list.find((s) => this.intersecting.has(s.id))?.id);

    if (id && id !== this.lastEmitted) {
      this.lastEmitted = id;
      this.sectionScrolled.emit(id);
    }
  }
}
