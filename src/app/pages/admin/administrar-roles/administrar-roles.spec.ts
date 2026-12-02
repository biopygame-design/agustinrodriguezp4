import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdministrarRoles } from './administrar-roles';

describe('AdministrarRoles', () => {
  let component: AdministrarRoles;
  let fixture: ComponentFixture<AdministrarRoles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministrarRoles]
    })
      .compileComponents();

    fixture = TestBed.createComponent(AdministrarRoles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
