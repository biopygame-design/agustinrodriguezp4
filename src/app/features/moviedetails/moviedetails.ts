
import {
  Component,
  input,
  signal,
  inject,
  computed,
  effect,
  OnDestroy
} from '@angular/core';

import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Movieservicie } from '../../core/service/movieservicie/movieservicie';
import { Resenasservice } from '../../core/resenasservice/resenasservice';
import { AuthService } from '../../core/service/authservice/authservice';
import { Resenasmodelo } from '../../core/models/resenasmodelo/resenasmodelo';
import { ListaEsperaService } from '../../core/service/lista-espera-service/lista-espera-service';
import { ButacasService } from '../../service/butacas-service/butacas-service';

@Component({
  imports: [FormsModule, DatePipe],
  selector: 'app-moviedetails',
  styleUrl: './moviedetails.css',
  templateUrl: './moviedetails.html',
})
export class Moviedetails implements OnDestroy {

  id = input.required<string>();

  private butacasService = inject(ButacasService);
  private listaEsperaService = inject(ListaEsperaService);
  private movieservicie = inject(Movieservicie);
  private resenaService = inject(Resenasservice);

  public authService = inject(AuthService);

  private router = inject(Router);

  // ==========================================
  // OFERTAS DE LISTA DE ESPERA
  // ==========================================

  ofertasPorFuncion = signal<Record<number, any>>({});
  cancelandoFuncion = signal<number | null>(null);
  tiempoRestantePorFuncion = signal<Record<number, number>>({});

  aceptandoOferta = signal<number | null>(null);

  private temporizador: ReturnType<typeof setInterval> | null = null;

  private refrescoLista: ReturnType<typeof setInterval> | null = null;

  // ==========================================
  // ESTADO DE LISTA DE ESPERA
  // ==========================================

  estadoListaPorFuncion = signal<Record<number, {
    estado: string;
    posicion: number | null;
  }>>({});

  anotandoEnEspera = signal(false);

  inscripcionEspera = signal<any | null>(null);

  posicionEspera = signal<number | null>(null);

  // ==========================================
  // DISPONIBILIDAD DE BUTACAS
  // ==========================================

  disponibilidadPorFuncion = signal<Record<number, {
    total: number;
    libres: number;
    agotada: boolean;
  }>>({});

  // ==========================================
  // PELÍCULA Y FUNCIONES
  // ==========================================

  pelicula = computed(() => {
    const todaslaspeliculas = this.movieservicie.peliculas();

    return todaslaspeliculas.find(p => p.id === this.id());
  });

  funcionesDisponibles = signal<any[]>([]);

  horarioSeleccionado = signal<any | null>(null);

  // ==========================================
  // RESEÑAS
  // ==========================================

  resenas = signal<Resenasmodelo[]>([]);

  promedioEstrellas = signal<number>(0);

  totalResenas = signal<number>(0);

  nuevaEstrellas = signal<number>(5);

  nuevoComentario = signal<string>('');

  enviando = signal<boolean>(false);

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor() {

    effect(async () => {

      const peliculaId = this.id();

      if (peliculaId) {
        await this.cargarResenas(peliculaId);
        await this.cargarFuncionesDePelicula(peliculaId);
      }

    });

    // Actualizar contador cada segundo
    this.temporizador = setInterval(() => {
      this.actualizarTiemposOfertas();
    }, 1000);

    // Consultar periódicamente las ofertas y posiciones
    this.refrescoLista = setInterval(() => {

      if (this.authService.currentUser()) {

        this.funcionesDisponibles().forEach(funcion => {
          this.cargarEstadoListaEspera(Number(funcion.id));
        });

      }

    }, 5000);
  }

  // ==========================================
  // CARGAR FUNCIONES Y DISPONIBILIDAD
  // ==========================================

  async cargarFuncionesDePelicula(peliculaId: string | number) {

    const idLimpio = String(peliculaId).trim();

    const funciones =
      await this.movieservicie.obtenerFuncionesPorPelicula(idLimpio);

    this.funcionesDisponibles.set(funciones);

    const disponibilidades = await Promise.all(
      funciones.map(async (funcion: any) => {

        try {

          const disponibilidad =
            await this.butacasService.obtenerDisponibilidad(
              Number(funcion.id)
            );

          return {
            id: Number(funcion.id),
            disponibilidad
          };

        } catch (error) {

          console.error(
            `Error consultando función ${funcion.id}:`,
            error
          );

          return {
            id: Number(funcion.id),
            disponibilidad: null
          };

        }

      })
    );

    const resultado: Record<number, any> = {};

    for (const item of disponibilidades) {

      if (item.disponibilidad) {
        resultado[item.id] = item.disponibilidad;
      }

    }

    this.disponibilidadPorFuncion.set(resultado);

    // Consultar estado de lista de espera
    if (this.authService.currentUser()) {

      await Promise.all(
        funciones.map(funcion =>
          this.cargarEstadoListaEspera(Number(funcion.id))
        )
      );

    }

    this.actualizarTiemposOfertas();
  }

  // ==========================================
  // CARGAR RESEÑAS
  // ==========================================

  async cargarResenas(peliculaId: string | number) {

    const resultado =
      await this.resenaService.obtenerResenasDePelicula(peliculaId);

    this.resenas.set(resultado.resenas);

    this.promedioEstrellas.set(resultado.promedio);

    this.totalResenas.set(resultado.total);
  }

  // ==========================================
  // SELECCIONAR HORARIO
  // ==========================================

  seleccionarHorario(funcion: any) {
    this.horarioSeleccionado.set(funcion);
  }

  // ==========================================
  // ENVIAR RESEÑA
  // ==========================================

  async enviarResena() {

    const comentarioActual = this.nuevoComentario().trim();

    if (!comentarioActual) return;

    try {

      this.enviando.set(true);

      await this.resenaService.agregarResena(
        this.id(),
        this.nuevaEstrellas(),
        comentarioActual
      );

      this.nuevoComentario.set('');

      this.nuevaEstrellas.set(5);

      await this.cargarResenas(this.id());

    } catch (error: any) {

      alert(error.message || 'Error al publicar la reseña');

    } finally {

      this.enviando.set(false);
    }
  }

  // ==========================================
  // CONTINUAR A BUTACAS
  // ==========================================

  continuarAAsientos() {
  const funcionActual = this.horarioSeleccionado();

  if (!funcionActual) {
    return;
  }

  if (funcionActual.estado?.toLowerCase() === 'cancelada') {
    alert('Esta función fue cancelada y no permite seleccionar butacas.');
    return;
  }

  this.router.navigate(['/butacas', funcionActual.id], {
    queryParams: {
      horario: funcionActual.horario_inicio
    }
  });
}

  // ==========================================
  // VERIFICAR SI ESTÁ AGOTADA
  // ==========================================

  estaAgotada(funcionId: number): boolean {

    return this.disponibilidadPorFuncion()[funcionId]?.agotada ?? false;
  }

  // ==========================================
  // ANOTARSE EN LISTA DE ESPERA
  // ==========================================

  async anotarmeEnEspera(funcion: any) {

    const usuario = this.authService.currentUser();

    if (!usuario) {
      alert('Tenés que iniciar sesión para anotarte.');
      return;
    }

    const funcionId = Number(funcion.id);

    const estadoActual = this.estadoListaPorFuncion()[funcionId];

    // Evitar anotarse dos veces desde la interfaz
    if (
      estadoActual?.estado === 'esperando' ||
      estadoActual?.estado === 'notificado'
    ) {
      alert('Ya estás anotado en la lista de espera.');
      return;
    }

    if (!this.estaAgotada(funcionId)) {
      alert('Esta función todavía tiene butacas disponibles.');
      return;
    }

    try {

      this.anotandoEnEspera.set(true);

      await this.listaEsperaService.anotarse(
        usuario.id,
        funcionId
      );

      await this.cargarEstadoListaEspera(funcionId);

      const posicion =
        await this.listaEsperaService.obtenerPosicion(
          usuario.id,
          funcionId
        );

      alert(
        `¡Te anotaste correctamente! Tu posición es ${
          posicion ?? 'pendiente de confirmar'
        }.`
      );

    } catch (error: any) {

      alert(error.message || 'No se pudo realizar la inscripción.');

      await this.cargarEstadoListaEspera(funcionId);

    } finally {

      this.anotandoEnEspera.set(false);
    }
  }

  // ==========================================
  // CONSULTAR ESTADO DE LISTA DE ESPERA
  // ==========================================

  async cargarEstadoListaEspera(funcionId: number) {

    const usuario = this.authService.currentUser();

    if (!usuario) return;

    try {

      const inscripcion =
        await this.listaEsperaService.obtenerInscripcion(
          usuario.id,
          funcionId
        );

      // No existe inscripción
      if (!inscripcion) {

        this.estadoListaPorFuncion.update(actual => {
          const copia = { ...actual };
          delete copia[funcionId];
          return copia;
        });

        this.ofertasPorFuncion.update(actual => {
          const copia = { ...actual };
          delete copia[funcionId];
          return copia;
        });

        return;
      }

      // El usuario está esperando
      if (inscripcion.estado === 'esperando') {

        const posicion =
          await this.listaEsperaService.obtenerPosicion(
            usuario.id,
            funcionId
          );

        this.estadoListaPorFuncion.update(actual => ({
          ...actual,
          [funcionId]: {
            estado: 'esperando',
            posicion
          }
        }));

        this.ofertasPorFuncion.update(actual => {
          const copia = { ...actual };
          delete copia[funcionId];
          return copia;
        });

        return;
      }

      // El usuario recibió una oferta
      if (inscripcion.estado === 'notificado') {

        const oferta =
          await this.listaEsperaService.obtenerOfertaPendiente(
            inscripcion.id
          );

        this.estadoListaPorFuncion.update(actual => ({
          ...actual,
          [funcionId]: {
            estado: 'notificado',
            posicion: null
          }
        }));

        if (oferta) {

          this.ofertasPorFuncion.update(actual => ({
            ...actual,
            [funcionId]: oferta
          }));

        } else {

          this.ofertasPorFuncion.update(actual => {
            const copia = { ...actual };
            delete copia[funcionId];
            return copia;
          });

        }

        return;
      }

      // Otros estados: vencido, cancelado o comprado
      this.estadoListaPorFuncion.update(actual => ({
        ...actual,
        [funcionId]: {
          estado: inscripcion.estado,
          posicion: null
        }
      }));

      this.ofertasPorFuncion.update(actual => {
        const copia = { ...actual };
        delete copia[funcionId];
        return copia;
      });

    } catch (error) {

      console.error(
        'Error al consultar la lista de espera:',
        error
      );

    }
  }

  // ==========================================
  // ACTUALIZAR CONTADORES
  // ==========================================

  actualizarTiemposOfertas() {

    const ofertas = this.ofertasPorFuncion();

    const tiempos: Record<number, number> = {};

    for (const [funcionId, oferta] of Object.entries(ofertas)) {

      const vencimiento =
        new Date(oferta.fecha_vencimiento).getTime();

      const segundos = Math.max(
        0,
        Math.ceil((vencimiento - Date.now()) / 1000)
      );

      tiempos[Number(funcionId)] = segundos;
    }

    this.tiempoRestantePorFuncion.set(tiempos);
  }

  // ==========================================
  // FORMATEAR CONTADOR
  // ==========================================

  formatearTiempo(segundos: number): string {

    const minutos = Math.floor(segundos / 60);

    const restantes = segundos % 60;

    return `${String(minutos).padStart(2, '0')}:${String(restantes).padStart(2, '0')}`;
  }

  // ==========================================
  // ACEPTAR OFERTA
  // ==========================================

  async aceptarOferta(funcionId: number) {

    const usuario = this.authService.currentUser();

    const oferta = this.ofertasPorFuncion()[funcionId];

    if (!usuario || !oferta) {
      alert('No se encontró una oferta pendiente.');
      return;
    }

    const segundosRestantes =
      this.tiempoRestantePorFuncion()[funcionId] ?? 0;

    if (segundosRestantes <= 0) {
      alert('La oferta venció. Ya no se puede aceptar.');
      return;
    }

    try {

      this.aceptandoOferta.set(funcionId);

      const codigoReserva =
        'CINE-UTN-' + Math.floor(100000 + Math.random() * 900000);

      const resultado =
        await this.butacasService.aceptarOfertaListaEspera(
          Number(oferta.id),
          codigoReserva
        );

      if (!resultado?.exito) {
        throw new Error(
          resultado?.mensaje || 'No se pudo aceptar la oferta.'
        );
      }

      this.ofertasPorFuncion.update(actual => {
        const copia = { ...actual };
        delete copia[funcionId];
        return copia;
      });

      this.tiempoRestantePorFuncion.update(actual => {
        const copia = { ...actual };
        delete copia[funcionId];
        return copia;
      });

      await this.cargarFuncionesDePelicula(this.id());

      alert(
        `¡Oferta aceptada!\n\n` +
        `Código de reserva: ${resultado.codigo_qr}\n` +
        `Butacas: ${resultado.asientos}\n` +
        `Total: $${resultado.total}`
      );

    } catch (error: any) {

      console.error('Error al aceptar oferta:', error);

      alert(error.message || 'No se pudo aceptar la oferta.');

    } finally {

      this.aceptandoOferta.set(null);
    }
  }

  // ==========================================
  // PROBAR VENCIMIENTO MANUALMENTE
  // ==========================================

  async probarVencimiento() {

    try {

      const cantidad =
        await this.butacasService.vencerOfertasListaEspera();

      alert(`Proceso ejecutado. Ofertas vencidas: ${cantidad}`);

      // Volver a consultar los estados de todos los usuarios
      await Promise.all(
        this.funcionesDisponibles().map(funcion =>
          this.cargarEstadoListaEspera(Number(funcion.id))
        )
      );

    } catch (error: any) {

      console.error('Error al vencer ofertas:', error);

      alert('Error: ' + error.message);
    }
  }

  // ==========================================
  // CONVERTIR ID A NÚMERO
  // ==========================================

  funcionIdNumerico(id: number | string): number {
    return Number(id);
  }

  // ==========================================
  // DESTRUIR COMPONENTE
  // ==========================================

  ngOnDestroy() {

    if (this.temporizador !== null) {
      clearInterval(this.temporizador);
    }

    if (this.refrescoLista !== null) {
      clearInterval(this.refrescoLista);
    }
  }
  async cancelarFuncion(funcion: any) {

  const funcionId = Number(funcion.id);

  const confirmar = confirm(
    '¿Estás seguro de cancelar esta función?\n\n' +
    'Se devolverá el importe de las entradas y del candy asociado ' +
    'a cada comprador. Las butacas quedarán liberadas.'
  );

  if (!confirmar) return;

  try {

    this.cancelandoFuncion.set(funcionId);

    const resultado =
      await this.movieservicie.cancelarFuncion(funcionId);

    if (!resultado.exito) {
      throw new Error(resultado.mensaje);
    }

    alert(
      `Función cancelada correctamente.\n` +
      `Entradas reembolsadas: ${resultado.entradas_canceladas ?? 0}`
    );

    await this.cargarFuncionesDePelicula(this.id());

  } catch (error: any) {

    console.error('Error al cancelar función:', error);

    alert(error.message || 'No se pudo cancelar la función.');

  } finally {

    this.cancelandoFuncion.set(null);

  }
}

}

