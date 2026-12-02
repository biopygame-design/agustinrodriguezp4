import { Component, inject } from '@angular/core';
import { Resenasmodelo } from '../models/resenasmodelo/resenasmodelo';
import { SupabaseService } from '../service/supabaseservicie/supabaseservice';
import { Inject } from '@angular/core';
import { Injectable } from '@angular/core';
@Injectable({
providedIn : 'root'
})
 

export class Resenasservice {
  private supabase = inject(SupabaseService).client;

  // Obtener reseñas de una película y el promedio
async obtenerResenasDePelicula(peliculaId: number | string) {
  const { data, error } = await this.supabase
    .from('resenas')
    .select('*')
    .eq('pelicula_id', peliculaId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error al obtener reseñas:', error.message);
    return { resenas: [], promedio: 0, total: 0 };
  }

  const idsUsuarios = [...new Set(
    (data || []).map(r => r.usuario_id)
  )];

  const { data: usuarios, error: errorUsuarios } = await this.supabase
    .from('usuarios')
    .select('id, nombre, apellido')
    .in('id', idsUsuarios);

  if (errorUsuarios) {
    console.error('Error al obtener usuarios:', errorUsuarios.message);
  }

  const resenas = (data || []).map(resena => {
    const usuario = usuarios?.find(
      u => u.id === resena.usuario_id
    );

    return {
      ...resena,
      usuarios: {
        nombre: usuario?.nombre || 'Usuario',
        apellido: usuario?.apellido || ''
      }
    };
  }) as unknown as Resenasmodelo[];

  const total = resenas.length;

  const promedio = total > 0
    ? Number((
        resenas.reduce((acc, curr) => acc + curr.estrellas, 0) / total
      ).toFixed(1))
    : 0;

  return { resenas, promedio, total };
}
  // Guardar una nueva reseña
  async agregarResena(peliculaId: number | string, estrellas: number, comentario: string) {
    const { data: { user } } = await this.supabase.auth.getUser();
    if (!user) throw new Error('Debes iniciar sesión para dejar una reseña.');

    const { error } = await this.supabase.from('resenas').insert({
      pelicula_id: peliculaId,
      usuario_id: user.id,
      estrellas,
      comentario
    });

    if (error) throw error;
  }

}
