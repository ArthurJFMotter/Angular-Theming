import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatStepper } from '@angular/material/stepper';
import { DynamicStepperComponent } from './dynamic-stepper.component';
import { StepAction } from '../../../core/models/stepper.model';

describe('DynamicStepperComponent', () => {
  let component: DynamicStepperComponent;
  let fixture: ComponentFixture<DynamicStepperComponent>;

  const config = {
    steps: [
      {
        id: 'welcome',
        label: 'Welcome',
        contentType: 'confirmation',
        message: 'Glad you are here',
        actions: [{ label: 'Next', type: 'next', isPrimary: true }],
      },
      {
        id: 'done',
        label: 'Done',
        contentType: 'confirmation',
        message: 'All set',
        actions: [{ label: 'Back', type: 'previous' }],
      },
    ],
  } as unknown as DynamicStepperComponent['config'];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicStepperComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(DynamicStepperComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', config);
    fixture.detectChanges();
  });

  it('should create and resolve its config', () => {
    expect(component).toBeTruthy();
    expect(component.resolvedConfig.steps.length).toBe(2);
  });

  it('renders every step label and the first step message', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Welcome');
    expect(text).toContain('Done');
    expect(text).toContain('Glad you are here');
  });

  describe('handleAction', () => {
    let stepper: jasmine.SpyObj<MatStepper>;
    beforeEach(() => {
      stepper = jasmine.createSpyObj<MatStepper>('MatStepper', ['next', 'previous', 'reset']);
    });

    it('drives the stepper for next, previous and reset', () => {
      component.handleAction({ label: 'n', type: 'next' } as StepAction, stepper);
      component.handleAction({ label: 'p', type: 'previous' } as StepAction, stepper);
      component.handleAction({ label: 'r', type: 'reset' } as StepAction, stepper);

      expect(stepper.next).toHaveBeenCalledTimes(1);
      expect(stepper.previous).toHaveBeenCalledTimes(1);
      expect(stepper.reset).toHaveBeenCalledTimes(1);
    });

    it('passes the collected form data to a custom actionFn', () => {
      const actionFn = jasmine.createSpy('actionFn');

      component.handleAction({ label: 'Finish', actionFn } as unknown as StepAction, stepper);

      expect(actionFn).toHaveBeenCalledWith(jasmine.any(Object));
      expect(stepper.next).not.toHaveBeenCalled();
    });
  });
});