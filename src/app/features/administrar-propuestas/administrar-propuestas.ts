import { Component, inject, OnInit,ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';

import {
  PropuestasService,
  PropuestaPelicula,
} from '../../core/service/propuestasservice/propuestasservice';

@Component({
  selector: 'app-administrar-propuestas',
  standalone: true,
  templateUrl: './administrar-propuestas.html',
})
export class AdministrarPropuestas implements OnInit {
  private propuestasService = inject(PropuestasService);
  private router = inject(Router);
private cdr = inject(ChangeDetectorRef);
  propuestas: PropuestaPelicula[] = [];
  cargando = false;
  mensaje = '';

  async ngOnInit() {
    await this.cargarPropuestas();
  }

 async cargarPropuestas() {
  this.cargando = true;
  this.mensaje = '';

  console.log('A: empieza la carga');

  try {
    this.propuestas =
      await this.propuestasService.obtenerPropuestas();

    console.log('B: propuestas recibidas', this.propuestas);

  } catch (error) {
    console.error('C: error cargando propuestas', error);
    this.mensaje = 'No se pudieron cargar las propuestas';

  } finally {
    this.cargando = false;
      this.cdr.detectChanges();

    console.log('D: terminó la carga');
  }
}

  async aceptar(propuesta: PropuestaPelicula) {
    const resultado =
      await this.propuestasService.aceptarPropuesta(propuesta.id);

    if (resultado) {
      await this.router.navigate(['/agregar'], {
        state: {
          propuesta: propuesta,
        },
      });
    } else {
      this.mensaje = 'No se pudo aceptar la propuesta';
    }
  }

  async rechazar(id: string) {
    const resultado =
      await this.propuestasService.rechazarPropuesta(id);

    this.mensaje = resultado
      ? 'Propuesta rechazada'
      : 'No se pudo rechazar la propuesta';

    await this.cargarPropuestas();
  }
}