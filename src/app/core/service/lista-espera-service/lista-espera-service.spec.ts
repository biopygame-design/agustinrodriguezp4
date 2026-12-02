import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListaEsperaService } from './lista-espera-service';

describe('ListaEsperaService', () => {
  let component: ListaEsperaService;
  let fixture: ComponentFixture<ListaEsperaService>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaEsperaService]
    })
      .compileComponents();

    fixture = TestBed.createComponent(ListaEsperaService);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
