
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../supabaseservicie/supabaseservice';
import { AuthService } from '../authservice/authservice';

export interface PropuestaPelicula {
  id: string;
  usuario_id: string;
  titulo: string;
  descripcion: string;
  motivo: string;
  estado: 'pendiente' | 'aceptada' | 'rechazada';
  created_at: string;
}

@Injectable({
  providedIn: 'root',
})
export class PropuestasService {
  private supabase = inject(SupabaseService).client;
  private authService = inject(AuthService);

  // Crear una propuesta
  async crearPropuesta(
    titulo: string,
    descripcion: string,
    motivo: string,
  ): Promise<boolean> {
    const usuario = this.authService.currentUser();

    if (!usuario) return false;

    // Comprobar si ya tiene una propuesta pendiente
    const { data: existente, error: errorConsulta } = await this.supabase
      .from('propuestas')
      .select('id')
      .eq('usuario_id', usuario.id)
      .eq('estado', 'pendiente')
      .maybeSingle();

    if (errorConsulta || existente) return false;

    // Insertar la nueva propuesta
    const { error } = await this.supabase.from('propuestas').insert({
      usuario_id: usuario.id,
      titulo,
      descripcion,
      motivo,
      estado: 'pendiente',
    });

    if (error) return false;

    return true;
  }

  // Obtener todas las propuestas (administrador)
  async obtenerPropuestas(): Promise<PropuestaPelicula[]> {
  console.log('1. Iniciando consulta de propuestas');

  const { data, error } = await this.supabase
    .from('propuestas')
    .select('*')
    .order('created_at', { ascending: false });

  console.log('2. Respuesta recibida de Supabase');

  if (error) {
    console.error('Error al obtener propuestas:', error);
    throw error;
  }

  console.log('3. Cantidad de propuestas:', data?.length);

  return data || [];
}

  // Obtener las propuestas del usuario actual
  async obtenerMisPropuestas(): Promise<PropuestaPelicula[]> {
    const usuario = this.authService.currentUser();

    if (!usuario) return [];

    const { data, error } = await this.supabase
      .from('propuestas')
      .select('*')
      .eq('usuario_id', usuario.id)
      .order('created_at', { ascending: false });

    if (error) return [];

    return data || [];
  }

  // Aceptar una propuesta
  async aceptarPropuesta(id: string): Promise<boolean> {
    return this.cambiarEstado(id, 'aceptada');
  }

  // Rechazar una propuesta
  async rechazarPropuesta(id: string): Promise<boolean> {
    return this.cambiarEstado(id, 'rechazada');
  }

  // Método privado para actualizar el estado
  private async cambiarEstado(
    id: string,
    estado: 'aceptada' | 'rechazada',
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('propuestas')
      .update({ estado })
      .eq('id', id)
      .eq('estado', 'pendiente')
      .select('id');

    if (error) return false;

    return (data?.length ?? 0) > 0;
  }
}
