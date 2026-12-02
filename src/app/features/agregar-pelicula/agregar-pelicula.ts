
import { Component, inject } from '@angular/core';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
} from '@angular/forms';

import { Router } from '@angular/router';
import { Movieservicie } from '../../core/service/movieservicie/movieservicie';
import { AuthService } from '../../core/service/authservice/authservice';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-agregar-pelicula',
  styleUrl: './agregar-pelicula.css',
  templateUrl: './agregar-pelicula.html',
})
export class AgregarPelicula {

  private serviciopelicula = inject(Movieservicie);
  private router = inject(Router);
  private authService = inject(AuthService);

  private propuesta = history.state.propuesta;

  generos = [
    'Terror',
    'Accion',
    'Comedia',
    'Documental',
    'Ciencia Ficción',
    'Fantasia',
    'No-Ficcion',
  ];

  peliculasform = new FormGroup({

    nombre: new FormControl(this.propuesta?.titulo || '', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(100),
    ]),

    sinopsis: new FormControl(this.propuesta?.descripcion || '', [
      Validators.required,
    ]),

    duracion: new FormControl('', [
      Validators.required,
    ]),

    genero: new FormControl('', [
      Validators.required,
    ]),

    idioma: new FormControl('', [
      Validators.required,
    ]),

    subtitulos: new FormControl('', [
      Validators.required,
    ]),

    portada: new FormControl('', [
      Validators.required,
    ]),

    clasificacion: new FormControl('', [
      Validators.required,
    ]),

    fecha_estreno: new FormControl('', [
      Validators.required,
    ]),

    precio: new FormControl(10, [
      Validators.required,
      Validators.min(1),
    ]),

    fecha_reestreno: new FormControl(''),

    es_preventa: new FormControl(false),

    precio_preventa: new FormControl<number | null>(null),

  });

  get f() {
    return this.peliculasform.controls;
  }

  async onSubmit(): Promise<void> {

    this.peliculasform.markAllAsTouched();

    if (this.peliculasform.invalid) {
      return;
    }

    const formValue = this.peliculasform.getRawValue();

    // Validar precio normal
    if (
      formValue.precio === null ||
      formValue.precio <= 0
    ) {
      alert('Ingresá un precio normal válido.');
      return;
    }

    // Validar precio de preventa
    if (formValue.es_preventa) {

      if (
        formValue.precio_preventa === null ||
        formValue.precio_preventa <= 0
      ) {
        alert('Si habilitás la preventa, ingresá un precio especial válido.');
        return;
      }

      if (formValue.precio_preventa >= formValue.precio) {
        alert('El precio de preventa debe ser menor al precio normal.');
        return;
      }
    }

    try {

      // Crear película
      const exito = await this.serviciopelicula.agregarPelicula({

        nombre: formValue.nombre!,

        sinopsis: formValue.sinopsis!,

        duracion: formValue.duracion!,

        genero: formValue.genero!,

        idioma: formValue.idioma!,

        subtitulos: formValue.subtitulos!,

        portada: formValue.portada!,

        precio: Number(formValue.precio),

        clasificacion: formValue.clasificacion!,

        fecha_estreno: formValue.fecha_estreno!,

        es_preventa: formValue.es_preventa!,

        precio_preventa: formValue.es_preventa
          ? Number(formValue.precio_preventa)
          : 0,

        fecha_reestreno: formValue.fecha_reestreno || null,

      });

      if (exito) {

        alert(`✅ Película "${formValue.nombre}" agregada exitosamente!`);

        await this.authService.registrarLog(
          'exito',
          `Se creó exitosamente la película "${formValue.nombre}"`
        );

        this.router.navigate(['/inicio']);

      } else {

        alert('❌ Error al agregar la película. Intentá nuevamente.');

      }

    } catch (error) {

      console.error('Error al crear película:', error);
      alert('❌ Ocurrió un error al agregar la película.');

    }

  }

}
