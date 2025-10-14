import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeNotificationListComponent } from './employee-notification-list.component';

describe('EmployeeNotificationListComponent', () => {
  let component: EmployeeNotificationListComponent;
  let fixture: ComponentFixture<EmployeeNotificationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeNotificationListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeNotificationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
