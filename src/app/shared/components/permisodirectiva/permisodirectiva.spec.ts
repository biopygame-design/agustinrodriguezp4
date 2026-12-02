import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Permisodirectiva } from './permisodirectiva';

describe('Permisodirectiva', () => {
  let component: Permisodirectiva;
  let fixture: ComponentFixture<Permisodirectiva>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Permisodirectiva]
    })
      .compileComponents();

    fixture = TestBed.createComponent(Permisodirectiva);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
