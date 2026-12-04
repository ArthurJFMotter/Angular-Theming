import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreferenceSliderComponent } from './preference-slider.component';

describe('PreferenceSliderComponent', () => {
  let component: PreferenceSliderComponent;
  let fixture: ComponentFixture<PreferenceSliderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreferenceSliderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PreferenceSliderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
