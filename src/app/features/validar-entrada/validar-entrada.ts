
import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ButacasService } from '../../service/butacas-service/butacas-service';
import { AuthService } from '../../core/service/authservice/authservice';

@Component({
  imports: [FormsModule, CommonModule],
  selector: 'app-validar-entrada',
  styleUrl: './validar-entrada.css',
  templateUrl: './validar-entrada.html',
})
export class ValidarEntrada {

  butacasService = inject(ButacasService);
  authservice = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  codigoIngresado: string = '';
  mensajeResultado: string = '';
  esExito: boolean = false;

  async validar() {

    if (!this.authservice.tienePermiso('funciones.ver')) {
      this.mensajeResultado = 'No tenés permiso para validar entradas.';
      this.esExito = false;
      this.cdr.detectChanges();
      return;
    }

    if (!this.codigoIngresado.trim()) {
      return;
    }

    const respuesta = await this.butacasService.validarEntradaPorCodigo(
      this.codigoIngresado
    );

    this.esExito = respuesta.exito;
    this.mensajeResultado = respuesta.mensaje;

    if (respuesta.exito) {
      this.codigoIngresado = '';

      await this.authservice.registrarLog(
        'Validación de entrada',
        'Se validó correctamente una entrada mediante su código.'
      );
    }

    this.cdr.detectChanges();
  }
}
