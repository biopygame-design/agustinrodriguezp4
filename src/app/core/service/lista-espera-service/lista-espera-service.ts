
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../supabaseservicie/supabaseservice';

@Injectable({
  providedIn: 'root'
})
export class ListaEsperaService {
  private supabaseService = inject(SupabaseService);

  private get supabase() {
    return this.supabaseService.client;
  }

  // Anotarse en la lista de espera
  async anotarse(usuarioId: string, funcionId: number) {
    const { data, error } = await this.supabase
      .from('lista_espera')
      .insert({
        usuario_id: usuarioId,
        funcion_id: funcionId,
        estado: 'esperando'
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Ya estás anotado en la lista de espera de esta función.');
      }

      throw error;
    }

    return data;
  }

  // Consultar si el usuario ya está anotado
  async obtenerInscripcion(usuarioId: string, funcionId: number) {
    const { data, error } = await this.supabase
      .from('lista_espera')
      .select('*')
      .eq('usuario_id', usuarioId)
      .eq('funcion_id', funcionId)
      .in('estado', ['esperando', 'notificado'])
      .maybeSingle();

    if (error) throw error;

    return data;
  }

  // Obtener posición del usuario en la cola
  // Obtener posición del usuario en la cola
async obtenerPosicion(usuarioId: string, funcionId: number) {
  const { data: inscripcion, error: errorInscripcion } =
    await this.supabase
      .from('lista_espera')
      .select('id')
      .eq('usuario_id', usuarioId)
      .eq('funcion_id', funcionId)
      .eq('estado', 'esperando')
      .maybeSingle();

  if (errorInscripcion) throw errorInscripcion;
  if (!inscripcion) return null;

  const { data, error } = await this.supabase.rpc(
    'obtener_posicion_lista_espera',
    { p_inscripcion_id: inscripcion.id }
  );

  if (error) throw error;

  return data;
}

async obtenerOfertaPendiente(inscripcionId: number) {
  const { data, error } = await this.supabase.rpc(
    'obtener_oferta_pendiente',
    {
      p_inscripcion_id: inscripcionId
    }
  );

  if (error) throw error;

  return data;
}

}
