import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegleFormComponent } from './regle-form.component';

describe('RegleFormComponent', () => {
  let component: RegleFormComponent;
  let fixture: ComponentFixture<RegleFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegleFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegleFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
