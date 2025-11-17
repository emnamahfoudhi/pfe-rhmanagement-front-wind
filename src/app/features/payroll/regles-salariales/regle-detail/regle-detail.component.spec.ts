import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegleDetailComponent } from './regle-detail.component';

describe('RegleDetailComponent', () => {
  let component: RegleDetailComponent;
  let fixture: ComponentFixture<RegleDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegleDetailComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegleDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
