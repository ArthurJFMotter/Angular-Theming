import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { ScrollService } from '../services/scroll.service';

@Directive({ selector: '[appScrollContainer]', standalone: true })
export class ScrollContainerDirective {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const scroll = inject(ScrollService);
    scroll.register(el);
    inject(DestroyRef).onDestroy(() => scroll.unregister(el));
  }
}