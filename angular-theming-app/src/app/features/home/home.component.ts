import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { AppUiStateService } from '../../core/services/app-ui-state.service';
import { SandboxNavComponent } from './components/navigation/sandbox-nav/sandbox-nav.component';
import { SandboxViewComponent } from './components/sandbox-view/sandbox-view.component';
import { SECTIONS_BY_MODE } from './data/sandbox.data';
import { SandboxViewMode } from './models/sandbox.model';
import { ScrollService } from '../../core/services/scroll.service';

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

  readonly viewMode = signal<SandboxViewMode>('elements');

  private readonly scroll = inject(ScrollService);
  private spyLocked = false;

  readonly currentSections = computed(() => {
    const mobile = this.ui.isMobile().matches;
    return SECTIONS_BY_MODE[this.viewMode()].filter(
      (s) => !(s.hideOnMobile && mobile),
    );
  });

  readonly activeSectionId = signal(this.currentSections()[0].id);

  switchMode(mode: SandboxViewMode) {
    this.viewMode.set(mode);
    this.activeSectionId.set(this.currentSections()[0].id);
    this.scroll.toTop('instant'); // the other view starts at its top, no animation
  }

  async onSectionSelected(id: string) {
    this.activeSectionId.set(id);
    this.spyLocked = true;
    await this.scroll.toElement(id);
    this.spyLocked = false;
  }

  onSectionScrolled(id: string) {
    if (!this.spyLocked) this.activeSectionId.set(id);
  }
}
