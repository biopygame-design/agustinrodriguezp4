import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { Butacamodelo } from '../../core/models/butacamodelo/butacamodelo';
import { Enviroments } from '../../enviroments/enviroments';

@Injectable({
  providedIn: 'root'
})
export class ButacasService {
  
  private supabase: SupabaseClient;
  private currentChannel: RealtimeChannel | null = null;
  
  public butacas = signal<Butacamodelo[]>([]);

  constructor() {
    this.supabase = createClient(
      Enviroments.supabase.url, 
      Enviroments.supabase.publickey
    );
  }

 // En tu ButacasService, ajustá el listener de Realtime para asegurarte de refrescar o actualizar bien:
  async cargarButacas(funcionId: number) {
    if (this.currentChannel) {
      await this.supabase.removeChannel(this.currentChannel);
    }

    const { data, error } = await this.supabase
      .from('butacas')
      .select('*')
      .eq('funcion_id', funcionId);
    
    if (error) {
      console.error('Error al cargar butacas:', error);
      return;
    }

    if (data) {
      this.butacas.set(data as Butacamodelo[]);
    }

    this.currentChannel = this.supabase
      .channel(`cambios-butacas-${funcionId}`)
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'butacas',
          filter: `funcion_id=eq.${funcionId}` 
        },
        (payload) => {
          // Si prefieres seguridad total ante actualizaciones masivas, 
          // podés llamar a cargarButacas(funcionId) de nuevo o actualizar el item específico:
          const updatedButaca = payload.new as Butacamodelo;
          if (!updatedButaca) return;

          this.butacas.update(listaActual => {
            const index = listaActual.findIndex(b => b.id === updatedButaca.id);
            if (index !== -1) {
              const copia = [...listaActual];
              copia[index] = updatedButaca;
              return copia;
            }
            return listaActual;
          });
        }
      );

    this.currentChannel.subscribe();
  }

  async confirmarCompraYOcuparButacas(
  idsButacas: number[],
  userId: string,
  funcionId: number,
  codigoReserva: string,
  nombresButacas: string,
  totalPagar: number,
  fechaFuncion?: string
) {
  try {
    console.log('COMPRA SEGURA:', {
  funcionId,
  idsButacas,
  userId
});
    const { data, error } = await this.supabase.rpc(
      
      'confirmar_compra_entradas',
      {
        p_funcion_id: funcionId,
        p_ids_butacas: idsButacas,
        p_codigo_qr: codigoReserva,
        p_asientos: nombresButacas,
        p_total: totalPagar
      }
      
    );
    console.log('RESPUESTA RPC:', { data, error });

    if (error) {
      throw error;
    }

    if (!data?.exito) {
      throw new Error(data?.mensaje || 'No se pudo completar la compra');
    }

    // Actualizar las butacas en el estado local.
    this.butacas.update(lista =>
      lista.map(b =>
        idsButacas.includes(b.id)
          ? {
              ...b,
              estado: 'ocupada',
              usuario_id: userId
            }
          : b
      )
    );

    return {
      exito: true,
      entradaId: data.entradaId
    };

  } catch (error: any) {
    console.error(
      'Error al registrar la compra:',
      error.message || error
    );

    return {
      exito: false,
      mensaje: error.message || 'Error al realizar la compra'
    };
  }
}
 
async crearFuncionYGenerarButacas(
  peliculaId: string,
  salaId: number,
  horarioInicio: string,
  horarioFin: string,
  fecha: string,
  formato: string = '2D'
) {
  if (!fecha) {
    return {
      exito: false,
      mensaje: 'Por favor selecciona la fecha de la función.'
    };
  }

  if (!horarioInicio || !horarioFin) {
    return {
      exito: false,
      mensaje: 'Por favor completa los horarios de inicio y fin.'
    };
  }

  // 1. Normalizar los horarios
  const normalizarHora = (h: string) => {
    const partes = h.split(':');
    const horas = partes[0].padStart(2, '0');
    const minutos = (partes[1] || '00').padStart(2, '0');
    const segundos = (partes[2] || '00').padStart(2, '0');

    return `${horas}:${minutos}:${segundos}`;
  };

  const inicioStr = normalizarHora(horarioInicio);
  const finStr = normalizarHora(horarioFin);

  // 2. Validar los horarios
  const [hInicio, mInicio, sInicio] = inicioStr.split(':').map(Number);
  const [hFin, mFin, sFin] = finStr.split(':').map(Number);

  const totalSegundosInicio =
    hInicio * 3600 + mInicio * 60 + sInicio;

  const totalSegundosFin =
    hFin * 3600 + mFin * 60 + sFin;

  if (
    hInicio > 23 || hFin > 23 ||
    mInicio > 59 || mFin > 59 ||
    sInicio > 59 || sFin > 59 ||
    totalSegundosFin <= totalSegundosInicio
  ) {
    return {
      exito: false,
      mensaje: 'Los horarios ingresados no son válidos.'
    };
  }

  // 3. Calcular el margen de 30 minutos
  const minutosInicio = hInicio * 60 + mInicio;
  const minutosFin = hFin * 60 + mFin;

  const inicioConMargen = Math.max(0, minutosInicio - 30);
  const finConMargen = Math.min(1439, minutosFin + 30);

  const formatoHora = (minutos: number) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;

    return `${String(horas).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  // 4. Comprobar cruces en la misma sala y fecha
  const { data: funcionesExistentes, error: errorBusqueda } =
    await this.supabase
      .from('funciones')
      .select('*')
      .eq('sala_id', salaId)
      .eq('fecha', fecha)
      .lt('horario_inicio', formatoHora(finConMargen))
      .gt('horario_fin', formatoHora(inicioConMargen));

  if (errorBusqueda) {
    console.error(
      'Error al validar funciones existentes:',
      errorBusqueda.message
    );

    return {
      exito: false,
      mensaje: 'Error al validar la disponibilidad de la sala.'
    };
  }

  if (funcionesExistentes && funcionesExistentes.length > 0) {
    return {
      exito: false,
      mensaje: 'La sala está ocupada o no respeta el margen mínimo de 30 minutos.'
    };
  }

  // 5. Crear la función incluyendo la fecha
  const horarioInicioDB = inicioStr.substring(0, 5);
  const horarioFinDB = finStr.substring(0, 5);

  const { data: nuevaFuncion, error: errorFuncion } =
    await this.supabase
      .from('funciones')
      .insert([
        {
          pelicula_id: peliculaId,
          sala_id: salaId,
          fecha: fecha,
          horario_inicio: horarioInicioDB,
          horario_fin: horarioFinDB,
          formato: formato
        }
      ])
      .select()
      .single();

  if (errorFuncion) {
    console.error(
      'Error al crear la función:',
      errorFuncion.message
    );

    return {
      exito: false,
      mensaje: errorFuncion.message
    };
  }

  // 6. Generar las butacas
  const funcionId = nuevaFuncion.id;

  const filas = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
    'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'
  ];

  const nuevasButacas = [];

  for (const fila of filas) {
    let tipoFila = 'normal';

    if (fila === 'J' || fila === 'K') {
      tipoFila = 'discapacitado';
    } else if (fila === 'R' || fila === 'S' || fila === 'T') {
      tipoFila = 'vip';
    }

    // Bloque izquierdo
    for (let i = 1; i <= 4; i++) {
      nuevasButacas.push({
        funcion_id: funcionId,
        fila,
        numero: i,
        bloque: 'izquierdo',
        tipo: tipoFila,
        estado: 'libre'
      });
    }

    // Bloque central
    const totalCentro =
      tipoFila === 'discapacitado' ? 14 : 20;

    for (let i = 1; i <= totalCentro; i++) {
      nuevasButacas.push({
        funcion_id: funcionId,
        fila,
        numero: i + 4,
        bloque: 'central',
        tipo: tipoFila,
        estado: 'libre'
      });
    }

    // Bloque derecho
    for (let i = 1; i <= 4; i++) {
      nuevasButacas.push({
        funcion_id: funcionId,
        fila,
        numero: i + 24,
        bloque: 'derecho',
        tipo: tipoFila,
        estado: 'libre'
      });
    }
  }

  const { error: errorButacas } = await this.supabase
    .from('butacas')
    .insert(nuevasButacas);

  if (errorButacas) {
    console.error(
      'Error al generar las butacas:',
      errorButacas.message
    );

    return {
      exito: false,
      mensaje: 'Función creada, pero falló la generación de butacas.'
    };
  }

  return {
    exito: true,
    mensaje: '¡Función creada y butacas generadas con éxito!'
  };
}

  // En tu butacas.service.ts o el servicio que uses para las películas
async obtenerPeliculas() {
  const { data, error } = await this.supabase
    .from('peliculas')
    .select('*');

  if (error) {
    console.error('Error al obtener películas:', error);
    throw error;
  }
  return data || [];
}
async validarEntradaPorCodigo(codigoIngresado: string) {
  if (!codigoIngresado || codigoIngresado.trim() === '') {
    return { exito: false, mensaje: 'Por favor, ingresa o escanea un código válido.' };
  }

  const codigoLimpio = codigoIngresado.trim();

  try {
    // 1. Buscar la entrada en Supabase por su código QR
    const { data: entrada, error: errorBusqueda } = await this.supabase
      .from('entradas')
      .select('*')
      .eq('codigo_qr', codigoLimpio)
      .maybeSingle();

    if (errorBusqueda) throw errorBusqueda;

    if (!entrada) {
      return { exito: false, mensaje: '❌ El código ingresado no existe en el sistema.' };
    }

    // 2. Verificar si el QR ya fue utilizado (regla de negocio: deja de funcionar)
    if (entrada.estado === 'usada') {
      return { 
        exito: false, 
        mensaje: `⚠️ ¡ATENCIÓN! Este QR ya fue utilizado anteriormente (Asientos: ${entrada.asientos}).` 
      };
    }

    // 3. Actualizar el estado a 'usada' para invalidarlo permanentemente
    const { error: errorUpdate } = await this.supabase
      .from('entradas')
      .update({ estado: 'usada' })
      .eq('id', entrada.id);

    if (errorUpdate) throw errorUpdate;

    return { 
      exito: true, 
      mensaje: `✅ ¡Acceso Autorizado! Entrada válida. Asientos: ${entrada.asientos}` 
    };

  } catch (error: any) {
    console.error('Error al validar la entrada:', error.message || error);
    return { exito: false, mensaje: 'Ocurrió un error al intentar validar el código.' };
  }
}
async liberarButacas(idsButacas: number[]): Promise<boolean> {
  try {
    if (!idsButacas || idsButacas.length === 0) {
      return false;
    }

    const { error } = await this.supabase
      .from('butacas')
      .update({
        estado: 'libre',
        usuario_id: null
      })
      .in('id', idsButacas);

    if (error) throw error;

    // Actualizamos también las butacas en memoria
    this.butacas.update(lista =>
      lista.map(b =>
        idsButacas.includes(b.id)
          ? { ...b, estado: 'libre', usuario_id: null }
          : b
      )
    );

    return true;

  } catch (error: any) {
    console.error('Error al liberar las butacas:', error.message || error);
    return false;
  }
}
async obtenerClasificacionPorFuncion(funcionId: number): Promise<string> {
  try {
    // 1. Buscamos la función actual para obtener el ID de su película
    const { data: funcionData, error: funcionError } = await this.supabase
      .from('funciones')
      .select('*')
      .eq('id', funcionId)
      .single();

    if (funcionError || !funcionData) {
      console.error('Error al buscar la función:', funcionError);
      return '';
    }

    // ⚠️ Identificá cómo se llama la columna que conecta la función con la película en tu base de datos 
    // (suele ser 'pelicula_id', 'idPelicula' o similar)
    const peliculaId = funcionData.pelicula_id || funcionData.idPelicula; 

    if (!peliculaId) {
      return funcionData.clasificacion || ''; // Por si la función tuviera la clasificación directa
    }

    // 2. Buscamos la clasificación directamente en la tabla peliculas usando ese ID
    const { data: peliculaData, error: peliculaError } = await this.supabase
      .from('peliculas')
      .select('clasificacion')
      .eq('id', peliculaId)
      .single();

    if (peliculaError || !peliculaData) {
      return '';
    }

    return peliculaData.clasificacion || '';
  } catch (e) {
    console.error('Error al obtener clasificación:', e);
    return '';
  }
}

async obtenerDisponibilidad(funcionId: number) {
  const { data, error } = await this.supabase
    .from('butacas')
    .select('id, estado')
    .eq('funcion_id', funcionId);

  if (error) {
    console.error('Error al consultar disponibilidad:', error);
    throw error;
  }

  const total = data?.length ?? 0;
  const libres = data?.filter(b => b.estado === 'libre').length ?? 0;

  return {
    total,
    libres,
    agotada: total > 0 && libres === 0
  };
}
async cancelarEntrada(entradaId: number) {
  const { data, error } = await this.supabase.rpc(
    'cancelar_entrada',
    {
      p_entrada_id: entradaId
    }
  );

  if (error) {
    console.error('Error al cancelar entrada:', error);
    throw error;
  }

  return data;
}

async aceptarOfertaListaEspera(ofertaId: number, codigoReserva: string) {
  const { data, error } = await this.supabase.rpc(
    'aceptar_oferta_lista_espera',
    {
      p_oferta_id: ofertaId,
      p_codigo_qr: codigoReserva
    }
  );

  if (error) {
    console.error('Error al aceptar la oferta:', error);
    throw error;
  }

  return data;
}
async vencerOfertasListaEspera() {
  const { data, error } = await this.supabase.rpc(
    'vencer_ofertas_lista_espera'
  );

  if (error) {
    console.error('Error al vencer ofertas:', error);
    throw error;
  }

  return data;
}


async obtenerPrecioPorFuncion(funcionId: number): Promise<{
  precio: number;
  esPreventaActiva: boolean;
}> {
  const { data: funcion, error: errorFuncion } = await this.supabase
    .from('funciones')
    .select('pelicula_id')
    .eq('id', funcionId)
    .single();

  if (errorFuncion || !funcion) {
    throw errorFuncion || new Error('No se encontró la función.');
  }

  const { data: pelicula, error: errorPelicula } = await this.supabase
    .from('peliculas')
    .select('precio, precio_preventa, es_preventa, fecha_estreno, fecha_reestreno')
    .eq('id', funcion.pelicula_id)
    .single();

  if (errorPelicula || !pelicula) {
    throw errorPelicula || new Error('No se encontró la película.');
  }

  const precioNormal = Number(pelicula.precio);
  const precioPreventa = Number(pelicula.precio_preventa);

  // Priorizar la fecha del reestreno
  const fechaObjetivo =
    pelicula.fecha_reestreno || pelicula.fecha_estreno;

  let diasRestantes = -1;

  if (fechaObjetivo) {
    const hoy = new Date();
    const hoyUTC = Date.UTC(
      hoy.getFullYear(),
      hoy.getMonth(),
      hoy.getDate()
    );

    const estreno = new Date(`${fechaObjetivo}T00:00:00`);

    const estrenoUTC = Date.UTC(
      estreno.getFullYear(),
      estreno.getMonth(),
      estreno.getDate()
    );

    diasRestantes = Math.round(
      (estrenoUTC - hoyUTC) / 86400000
    );
  }

  const esPreventaActiva =
    pelicula.es_preventa === true &&
    diasRestantes >= 1 &&
    diasRestantes <= 7 &&
    precioPreventa > 0;

  return {
    precio: esPreventaActiva ? precioPreventa : precioNormal,
    esPreventaActiva
  };
}




}