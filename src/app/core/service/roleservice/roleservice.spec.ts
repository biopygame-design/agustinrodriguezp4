import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Roleservice } from './roleservice';

describe('Roleservice', () => {
  let component: Roleservice;
  let fixture: ComponentFixture<Roleservice>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Roleservice]
    })
      .compileComponents();

    fixture = TestBed.createComponent(Roleservice);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
