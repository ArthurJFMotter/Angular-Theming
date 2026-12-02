import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { SandboxViewMode, SandboxSection } from '../../../models/sandbox.model';

@Component({
  selector: 'app-sandbox-nav',
  standalone: true,
  imports: [MatButtonToggleModule, MatMenuModule, MatIconModule],
  templateUrl: './sandbox-nav.component.html',
  styleUrl: './sandbox-nav.component.scss',
})
export class SandboxNavComponent {
  @Input({ required: true }) viewMode!: SandboxViewMode;
  @Input({ required: true }) sections: SandboxSection[] = [];
  @Input({ required: true }) activeSectionId!: string;

  @Output() viewModeChange = new EventEmitter<SandboxViewMode>();
  @Output() sectionSelected = new EventEmitter<string>();

  private pendingId: string | null = null;

  onModeChange(mode: SandboxViewMode) {
    this.viewModeChange.emit(mode);
  }

  /** Desktop list: report the choice right away. */
  scrollToSection(id: string) {
    this.sectionSelected.emit(id);
  }

  /** Mobile menu: remember the choice and report it once the menu has closed. */
  chooseFromMenu(id: string) {
    this.pendingId = id;
  }

  onMenuClosed() {
    const id = this.pendingId;
    this.pendingId = null;
    if (id) requestAnimationFrame(() => this.sectionSelected.emit(id));
  }

  get activeSection() {
    return this.sections.find((s) => s.id === this.activeSectionId);
  }
}