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
import { ScrollService } from '../../../../core/services/scroll.service';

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

  private emitActive(entered?: string): void {
    const list = this.sections();
    if (!list.length) return;
    const id = this.atBottom
      ? list[list.length - 1].id
      : (entered ?? list.find((s) => this.intersecting.has(s.id))?.id);
    if (id) this.sectionScrolled.emit(id);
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

  private readonly observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => this.onIntersect(entries), {
          rootMargin: '-10% 0px -70% 0px',
        });

  private readonly scroll = inject(ScrollService);

  constructor() {
    effect(() => {
      const elements = this.targets().map((t) => t.nativeElement);
      this.observer?.disconnect();
      this.intersecting.clear();
      elements.forEach((el) => this.observer?.observe(el));
    });

    effect((onCleanup) => {
      const container = this.scroll.container();
      if (!container) return;

      const onScroll = () => {
        const scrollable = container.scrollHeight > container.clientHeight + 1;
        const bottom =
          scrollable &&
          Math.ceil(container.scrollTop + container.clientHeight) >=
            container.scrollHeight - 2;
        if (bottom !== this.atBottom) {
          this.atBottom = bottom;
          this.emitActive();
        }
      };
      container.addEventListener('scroll', onScroll, { passive: true });
      onCleanup(() => container.removeEventListener('scroll', onScroll));
    });

    inject(DestroyRef).onDestroy(() => this.observer?.disconnect());
  }
}
