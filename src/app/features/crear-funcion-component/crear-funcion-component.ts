
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButacasService } from '../../service/butacas-service/butacas-service';
import { AuthService } from '../../core/service/authservice/authservice';

@Component({
  selector: 'app-crear-funcion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './crear-funcion-component.html',
  styleUrls: ['./crear-funcion-component.css']
})
export class CrearFuncionComponent {
  private butacasService = inject(ButacasService);
  private cdr = inject(ChangeDetectorRef);
  private servicioauth = inject(AuthService);

  peliculaId: string | null = null;
  salaId: number = 1;
  fecha: string = '';
  horarioInicio: string = '';
  horarioFin: string = '';
  cargando: boolean = false;
  mensajeResultado: string = '';
  formato: string = '2D';

  listaPeliculas: any[] = [];

  ngOnInit() {
    this.cargarPeliculas();
  }

  async cargarPeliculas() {
  try {
    this.listaPeliculas = await this.butacasService.obtenerPeliculas();
    this.cdr.detectChanges();

  } catch (error) {
    console.error('Error al cargar las películas:', error);
    this.cdr.detectChanges();
  }
}

  async programarFuncion() {
  if (this.cargando) return;

  if (!this.peliculaId) {
    alert('Por favor selecciona una película.');
    return;
  }

  if (!this.fecha || !this.horarioInicio || !this.horarioFin) {
    alert('Por favor completa la fecha y los horarios.');
    return;
  }

  this.cargando = true;
  this.mensajeResultado = '';
  this.cdr.detectChanges();

  try {
    console.log('Datos enviados:', {
      peliculaId: this.peliculaId,
      salaId: this.salaId,
      fecha: this.fecha,
      horarioInicio: this.horarioInicio,
      horarioFin: this.horarioFin
    });

    const resultado = await this.butacasService.crearFuncionYGenerarButacas(
      this.peliculaId,
      Number(this.salaId),
      this.horarioInicio,
      this.horarioFin,
      this.fecha,
      this.formato

    );

    console.log('Resultado recibido:', resultado);

    this.mensajeResultado = resultado.mensaje;

    if (!resultado.exito) {
      alert(resultado.mensaje);
      return;
    }

    alert(resultado.mensaje);

    this.fecha = '';
    this.horarioInicio = '';
    this.horarioFin = '';
    this.peliculaId = null;

  } catch (error: any) {
    console.error('ERROR COMPLETO AL CREAR FUNCIÓN:', error);

    this.mensajeResultado =
      error?.message || 'Ocurrió un error inesperado.';

    alert(this.mensajeResultado);

  } finally {
    this.cargando = false;
    this.cdr.detectChanges();

    try {
      await this.servicioauth.registrarLog(
        'Creación de función',
        'Se intentó crear una nueva función de película'
      );
    } catch (error) {
      console.error('Error al registrar log:', error);
    }
  }
  }
}
