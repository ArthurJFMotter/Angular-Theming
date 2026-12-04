import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SandboxViewComponent } from './sandbox-view.component';

describe('SandboxViewComponent', () => {
  let component: SandboxViewComponent;
  let fixture: ComponentFixture<SandboxViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SandboxViewComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SandboxViewComponent);
    fixture.componentRef.setInput('sections', []);

    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
