import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeMessagerieComponent } from './employee-messagerie.component';

describe('EmployeeMessagerieComponent', () => {
  let component: EmployeeMessagerieComponent;
  let fixture: ComponentFixture<EmployeeMessagerieComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeMessagerieComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeMessagerieComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
