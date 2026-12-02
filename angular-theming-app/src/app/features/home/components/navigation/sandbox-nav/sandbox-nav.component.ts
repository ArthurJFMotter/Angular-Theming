import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { SandboxViewMode, SandboxSection } from '../../../models/sandbox.model';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-sandbox-nav',
  standalone: true,
  imports: [MatButtonToggleModule, MatMenuModule, MatIconModule],
  templateUrl: './sandbox-nav.component.html',
  styleUrl: './sandbox-nav.component.scss',
})
export class SandboxNavComponent implements OnChanges {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @Input({ required: true }) viewMode!: SandboxViewMode;
  @Input({ required: true }) sections: SandboxSection[] = [];
  @Input({ required: true }) activeSectionId!: string;

  @Output() viewModeChange = new EventEmitter<SandboxViewMode>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeSectionId'] || changes['sections']) {
      queueMicrotask(() => this.centerActivePill());
    }
  }

  private centerActivePill(): void {
    const menu =
      this.host.nativeElement.querySelector<HTMLElement>('.spy-menu');
    const active = menu?.querySelector<HTMLElement>('.active');
    if (!menu || !active) return;

    // Only touch the menu if it actually overflows horizontally
    if (menu.scrollWidth <= menu.clientWidth) return;

    const target =
      active.offsetLeft - (menu.clientWidth - active.offsetWidth) / 2;

    menu.scrollTo({ left: target, behavior: 'smooth' });
  }

  onModeChange(mode: SandboxViewMode) {
    this.viewModeChange.emit(mode);
  }

  scrollToSection(id: string) {
    // No explicit `behavior`: the page's CSS `scroll-behavior` decides. With
    // `html { scroll-behavior: smooth }` that is smooth, and the library resets it to
    // `auto` when Motion is Off; the reduced-motion media query below does the same.
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }

  get activeSection() {
  return this.sections.find((s) => s.id === this.activeSectionId);
}
}
