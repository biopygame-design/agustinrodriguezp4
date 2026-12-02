import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdministrarPropuestas } from './administrar-propuestas';

describe('AdministrarPropuestas', () => {
  let component: AdministrarPropuestas;
  let fixture: ComponentFixture<AdministrarPropuestas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministrarPropuestas]
    })
      .compileComponents();

    fixture = TestBed.createComponent(AdministrarPropuestas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
