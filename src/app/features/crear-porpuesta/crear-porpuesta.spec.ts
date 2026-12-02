import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CrearPorpuesta } from './crear-porpuesta';

describe('CrearPorpuesta', () => {
  let component: CrearPorpuesta;
  let fixture: ComponentFixture<CrearPorpuesta>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrearPorpuesta]
    })
      .compileComponents();

    fixture = TestBed.createComponent(CrearPorpuesta);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
