import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScaleDefinition } from 'ng-material-preferences';
import { PreferenceSliderComponent } from './preference-slider.component';

describe('PreferenceSliderComponent', () => {
  let component: PreferenceSliderComponent;
  let fixture: ComponentFixture<PreferenceSliderComponent>;
  let emitted: jasmine.Spy;

  const scale = { min: 0, max: 2, step: 0.05 } as ScaleDefinition;

  const setup = (value: number, extra: Record<string, unknown> = {}) => {
    fixture.componentRef.setInput('label', 'Corner Radius');
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('scale', scale);
    Object.entries(extra).forEach(([k, v]) => fixture.componentRef.setInput(k, v));
    fixture.detectChanges();
  };

  const buttons = () =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')) as HTMLButtonElement[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreferenceSliderComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PreferenceSliderComponent);
    component = fixture.componentInstance;
    emitted = jasmine.createSpy('valueChange');
    component.valueChange.subscribe(emitted);
  });

  it('should create and show label and display value', () => {
    setup(1, { displayValue: '100%' });
    expect(component).toBeTruthy();
    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Corner Radius');
    expect(text).toContain('100%');
  });

  it('steps up and down by the scale step', () => {
    setup(1);
    const [minus, plus] = buttons();

    plus.click();
    expect(emitted).toHaveBeenCalledWith(1.05);

    minus.click();
    expect(emitted).toHaveBeenCalledWith(0.95);
  });

  it('rounds floating-point noise (1.1 + 0.05 is 1.1500000000000001)', () => {
    setup(1.1);
    buttons()[1].click();
    expect(emitted).toHaveBeenCalledWith(1.15);
  });

  it('does not go past the limits', () => {
    setup(2);
    buttons()[1].click();
    expect(emitted).not.toHaveBeenCalled();

    fixture.componentRef.setInput('value', 0);
    fixture.detectChanges();
    buttons()[0].click();
    expect(emitted).not.toHaveBeenCalled();
  });

  it('disables both buttons when disabled', () => {
    setup(1, { disabled: true });
    const [minus, plus] = buttons();
    expect(minus.disabled).toBeTrue();
    expect(plus.disabled).toBeTrue();
  });
});