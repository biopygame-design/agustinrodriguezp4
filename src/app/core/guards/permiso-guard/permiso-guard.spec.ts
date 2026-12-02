import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PermisoGuard } from './permiso-guard';

describe('PermisoGuard', () => {
  let component: PermisoGuard;
  let fixture: ComponentFixture<PermisoGuard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermisoGuard]
    })
      .compileComponents();

    fixture = TestBed.createComponent(PermisoGuard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
