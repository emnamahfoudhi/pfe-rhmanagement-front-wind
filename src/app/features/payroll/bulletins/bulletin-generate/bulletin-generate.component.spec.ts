import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BulletinGenerateComponent } from './bulletin-generate.component';

describe('BulletinGenerateComponent', () => {
  let component: BulletinGenerateComponent;
  let fixture: ComponentFixture<BulletinGenerateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BulletinGenerateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BulletinGenerateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
