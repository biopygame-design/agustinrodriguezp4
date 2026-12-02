
import { Component, inject, signal } from '@angular/core';
import { EntradaSupabaseModelo } from '../../core/models/entrada-modelo/entrada-modelo';
import { SupabaseService } from '../../core/service/supabaseservicie/supabaseservice';
import { AuthService } from '../../core/service/authservice/authservice';
import { CommonModule } from '@angular/common';
import { ButacasService } from '../../service/butacas-service/butacas-service';

@Component({
  imports: [CommonModule],
  selector: 'app-perfilcompras',
  styleUrl: './perfilcompras.css',
  templateUrl: './perfilcompras.html',
})
export class Perfilcompras {
  listasEspera = signal<any[]>([]);
  authService = inject(AuthService);
  supabaseService = inject(SupabaseService);
  butacasservice = inject(ButacasService);

  usuario = this.authService.currentUserData;
  entradas = signal<EntradaSupabaseModelo[]>([]);

  getNombrePelicula(entrada: any): string {
    return entrada.funciones?.peliculas?.nombre || 'Película desconocida';
  }

  constructor() {
    this.cargarDatosUsuarioYEntradas();
  }

  private async cargarDatosUsuarioYEntradas() {
  const user = this.authService.currentUser();

  if (user) {
    await Promise.all([
      this.cargarEntradas(user.id),
      this.cargarListasEspera(user.id),
    ]);
  }
}

  async cargarEntradas(userId: string) {
    // 1. Obtener las entradas del usuario
    const { data: entradasData, error } = await this.supabaseService.client
      .from('entradas')
      .select('*')
      .eq('usuario_id', userId);

    if (error || !entradasData) {
      console.error('Error al obtener entradas:', error?.message);
      this.entradas.set([]);
      return;
    }

    // 2. Obtener los datos de las funciones y películas
    const entradasEnriquecidas = await Promise.all(
      entradasData.map(async (entrada) => {
        let nombrePelicula = 'Película desconocida';
        let funcionData = null;

        if (entrada.funcion_id) {
          const { data: funcion } = await this.supabaseService.client
            .from('funciones')
            .select('*')
            .eq('id', entrada.funcion_id)
            .single();

          if (funcion) {
            funcionData = funcion;

            const { data: peli } = await this.supabaseService.client
              .from('peliculas')
              .select('nombre')
              .eq('id', funcion.pelicula_id)
              .single();

            if (peli) {
              nombrePelicula = peli.nombre;
            }
          }
        }

        return {
          ...entrada,
          funciones: {
            ...funcionData,
            peliculas: { nombre: nombrePelicula },
          },
        };
      })
    );

    this.entradas.set(entradasEnriquecidas);
  }

  
async cancelarEntrada(entrada: any) {
  // 1. Validar el estado de la entrada
  if (entrada.estado === 'usada' || entrada.estado === 'cancelada') {
    alert('❌ Esta entrada ya no se puede cancelar.');
    return;
  }

  // 2. Confirmar la cancelación
  const confirmar = confirm(
    '¿Estás seguro de que querés cancelar esta entrada?'
  );

  if (!confirmar) return;

  try {
    // 3. Ejecutar la cancelación atómica en Supabase
    const { data, error } = await this.supabaseService.client.rpc(
      'cancelar_entrada',
      {
        p_entrada_id: entrada.id
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.exito) {
      alert(data?.mensaje || 'No se pudo cancelar la entrada.');
      return;
    }

    // 4. Registrar la acción en los logs
    try {
      await this.authService.registrarLog(
        'Devolución de entrada',
        `Se canceló la reserva #${entrada.id} y se acreditaron $${data.credito_devuelto}.`
      );
    } catch (error) {
      console.error('Error al registrar el log:', error);
    }

    // 5. Actualizar la interfaz
    entrada.estado = 'cancelada';

    alert(
      `¡Reserva cancelada con éxito! Se liberaron las butacas y se acreditaron $${data.credito_devuelto} en tu cuenta como crédito.`
    );

    const user = this.authService.currentUser();

    if (user) {
      await this.cargarEntradas(user.id);
    }

  } catch (error: any) {
    console.error('Error al cancelar la entrada:', error);

    alert(
      error?.message ||
      'Ocurrió un error al cancelar la entrada.'
    );
  }
}

  async cargarListasEspera(userId: string) {
  const { data, error } = await this.supabaseService.client
    .from('lista_espera')
    .select('*')
    .eq('usuario_id', userId)
    .in('estado', ['esperando', 'notificado'])
    .order('fecha_inscripcion', { ascending: true });

  if (error) {
    console.error('Error al cargar listas de espera:', error);
    this.listasEspera.set([]);
    return;
  }

  const listasEnriquecidas = await Promise.all(
    (data ?? []).map(async (inscripcion) => {
      const { data: funcion, error: errorFuncion } =
        await this.supabaseService.client
          .from('funciones')
          .select('*')
          .eq('id', inscripcion.funcion_id)
          .maybeSingle();

      let nombrePelicula = 'Película desconocida';

      if (funcion) {
        const { data: pelicula } = await this.supabaseService.client
          .from('peliculas')
          .select('nombre')
          .eq('id', funcion.pelicula_id)
          .maybeSingle();

        nombrePelicula = pelicula?.nombre ?? nombrePelicula;
      }

      if (errorFuncion) {
        console.error('Error al consultar función:', errorFuncion);
      }

      let posicion: number | null = null;

if (inscripcion.estado === 'esperando') {
  const { data: resultado, error: errorPosicion } =
    await this.supabaseService.client.rpc(
      'obtener_posicion_lista_espera',
      { p_inscripcion_id: inscripcion.id }
    );

  if (errorPosicion) {
    console.error('Error al calcular posición:', errorPosicion);
  } else {
    posicion = resultado;
  }
}

      return {
        ...inscripcion,
        pelicula: nombrePelicula,
        fecha: funcion?.fecha ?? 'Sin fecha',
        horario: funcion?.horario_inicio ?? 'Sin horario',
        posicion,
      };
    })
  );

  this.listasEspera.set(listasEnriquecidas);
}
}
