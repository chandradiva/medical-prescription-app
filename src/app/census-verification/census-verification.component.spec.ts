import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CensusVerificationComponent } from './census-verification.component';

describe('CensusVerificationComponent', () => {
  let component: CensusVerificationComponent;
  let fixture: ComponentFixture<CensusVerificationComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CensusVerificationComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CensusVerificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
