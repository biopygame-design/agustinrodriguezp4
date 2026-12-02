
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PropuestasService } from '../../core/service/propuestasservice/propuestasservice';
@Component({
  selector: 'app-crear-porpuesta',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './crear-porpuesta.html',
})
export class CrearPropuesta {
  private propuestasService = inject(PropuestasService);

  titulo = '';
  descripcion = '';
  motivo = '';

  mensaje = '';
  cargando = false;

  async enviarPropuesta() {
    if (
      !this.titulo.trim() ||
      !this.descripcion.trim() ||
      !this.motivo.trim()
    ) {
      this.mensaje = 'Completá todos los campos';
      return;
    }

    this.cargando = true;

    const resultado = await this.propuestasService.crearPropuesta(
      this.titulo,
      this.descripcion,
      this.motivo,
    );

    this.cargando = false;

    if (resultado) {
      this.mensaje = 'Propuesta enviada correctamente';

      this.titulo = '';
      this.descripcion = '';
      this.motivo = '';
    } else {
      this.mensaje =
        'No se pudo enviar. Puede que ya tengas una propuesta pendiente.';
    }
  }
}
