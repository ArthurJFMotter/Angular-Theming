import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HomeComponent } from './home.component';
import { AppUiStateService } from '../../core/services/app-ui-state.service';
import { ScrollService } from '../../core/services/scroll.service';
import { SECTIONS_BY_MODE } from './data/sandbox.data';
import { SandboxSection, SandboxViewMode } from './models/sandbox.model';

@Component({ selector: 'app-sandbox-nav', standalone: true, template: '' })
class StubNavComponent {
  @Input() viewMode!: SandboxViewMode;
  @Input() sections: SandboxSection[] = [];
  @Input() activeSectionId!: string;
  @Output() viewModeChange = new EventEmitter<SandboxViewMode>();
  @Output() sectionSelected = new EventEmitter<string>();
}

@Component({ selector: 'app-sandbox-view', standalone: true, template: '' })
class StubViewComponent {
  @Input() sections: SandboxSection[] = [];
  @Output() sectionScrolled = new EventEmitter<string>();
}

describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let component: HomeComponent;
  let isMobile: ReturnType<typeof signal<{ matches: boolean }>>;
  let scroll: jasmine.SpyObj<ScrollService>;

  const ids = (list: SandboxSection[]) => list.map((s) => s.id);
  const elementIds = ids(SECTIONS_BY_MODE.elements);
  const layoutIds = ids(SECTIONS_BY_MODE.layouts);

  const nav = () =>
    fixture.debugElement.query(By.directive(StubNavComponent)).componentInstance as StubNavComponent;
  const view = () =>
    fixture.debugElement.query(By.directive(StubViewComponent)).componentInstance as StubViewComponent;

  beforeEach(async () => {
    isMobile = signal({ matches: false });
    scroll = jasmine.createSpyObj<ScrollService>('ScrollService', ['toTop', 'toElement']);
    scroll.toElement.and.returnValue(Promise.resolve());

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        { provide: AppUiStateService, useValue: { isMobile } },
        { provide: ScrollService, useValue: scroll },
      ],
    })
      .overrideComponent(HomeComponent, {
        set: { imports: [StubNavComponent, StubViewComponent] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('sections', () => {
    it('starts in Elements with the first section active', () => {
      expect(component.viewMode()).toBe('elements');
      expect(component.activeSectionId()).toBe(elementIds[0]);
    });

    it('gives the nav and the view the same filtered list', () => {
      expect(ids(nav().sections)).toEqual(elementIds);
      expect(view().sections).toBe(nav().sections);
    });

    it('hides hideOnMobile sections on mobile and shows them again on desktop', () => {
      component.switchMode('layouts');
      const hidden = SECTIONS_BY_MODE.layouts.filter((s) => s.hideOnMobile).map((s) => s.id);
      expect(hidden.length).toBeGreaterThan(0);

      isMobile.set({ matches: true });
      expect(ids(component.currentSections())).not.toContain(hidden[0]);

      isMobile.set({ matches: false });
      expect(ids(component.currentSections())).toContain(hidden[0]);
    });
  });

  describe('switchMode', () => {
    it('switches the list, resets the active section and jumps to the top instantly', () => {
      component.onSectionScrolled(elementIds[2]);

      component.switchMode('layouts');

      expect(component.viewMode()).toBe('layouts');
      expect(component.activeSectionId()).toBe(layoutIds[0]);
      expect(scroll.toTop).toHaveBeenCalledOnceWith('instant');
    });

    it('is triggered by the nav', () => {
      nav().viewModeChange.emit('layouts');
      fixture.detectChanges();

      expect(component.viewMode()).toBe('layouts');
      expect(ids(nav().sections)).toEqual(layoutIds.filter((id) => ids(component.currentSections()).includes(id)));
    });
  });

  describe('scroll spy', () => {
    it('follows the view while nothing is locked', () => {
      view().sectionScrolled.emit(elementIds[2]);
      expect(component.activeSectionId()).toBe(elementIds[2]);
    });

    it('selects the clicked section immediately and scrolls to it', async () => {
      nav().sectionSelected.emit(elementIds[3]);

      expect(component.activeSectionId()).toBe(elementIds[3]);
      expect(scroll.toElement).toHaveBeenCalledWith(elementIds[3]);
      await fixture.whenStable();
    });

    it('ignores the spy while a click-scroll is in flight, then follows it again', async () => {
      let settle!: () => void;
      scroll.toElement.and.returnValue(new Promise<void>((resolve) => (settle = resolve)));

      const pending = component.onSectionSelected(elementIds[4]);
      component.onSectionScrolled(elementIds[1]); // passing through on the way
      expect(component.activeSectionId()).toBe(elementIds[4]);

      settle();
      await pending;

      component.onSectionScrolled(elementIds[2]);
      expect(component.activeSectionId()).toBe(elementIds[2]);
    });
  });
});