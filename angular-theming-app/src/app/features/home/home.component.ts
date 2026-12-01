import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { AppUiStateService } from '../../core/services/app-ui-state.service';
import { SandboxNavComponent } from './components/navigation/sandbox-nav/sandbox-nav.component';
import { SandboxViewComponent } from './components/sandbox-view/sandbox-view.component';
import { ELEMENT_SECTIONS, LAYOUT_SECTIONS } from './data/sandbox.data';
import { SandboxViewMode } from './models/sandbox.model';

@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SandboxNavComponent, SandboxViewComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly ui = inject(AppUiStateService);

  readonly elements = ELEMENT_SECTIONS;
  readonly layouts = LAYOUT_SECTIONS;

  readonly viewMode = signal<SandboxViewMode>('elements');
  readonly activeSectionId = signal<string>(this.elements[0].id);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** One filtered list, shared by the nav and the view, so the nav never links to a hidden section. */
  readonly currentSections = computed(() => {
    const all = this.viewMode() === 'elements' ? this.elements : this.layouts;
    const mobile = this.ui.isMobile().matches;
    return all.filter((section) => !(section.hideOnMobile && mobile));
  });

  switchMode(mode: SandboxViewMode) {
    this.viewMode.set(mode);
    this.activeSectionId.set(this.currentSections()[0].id);
    this.host.nativeElement.scrollIntoView({
      block: 'start',
      behavior: 'instant',
    });
  }
}
