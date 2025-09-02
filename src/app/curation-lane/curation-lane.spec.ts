import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CurationLane } from './curation-lane';

describe('CurationLane', () => {
  let component: CurationLane;
  let fixture: ComponentFixture<CurationLane>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CurationLane]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CurationLane);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
