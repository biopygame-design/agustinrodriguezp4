import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Propuestasservice } from './propuestasservice';

describe('Propuestasservice', () => {
  let component: Propuestasservice;
  let fixture: ComponentFixture<Propuestasservice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Propuestasservice]
    })
      .compileComponents();

    fixture = TestBed.createComponent(Propuestasservice);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
