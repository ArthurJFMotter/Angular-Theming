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
  }
}
