
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../supabaseservicie/supabaseservice';

export interface Rol {
  nombre: string;
  descripcion: string;
  es_sistema: boolean;
}

export interface Permiso {
  clave: string;
  descripcion: string;
}
export interface UsuarioRol {
  id: string;
  correo: string;
  nombre: string;
  apellido: string;
  rol_actual: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class RolesService {
  private supabase = inject(SupabaseService).client;

  // Obtener todos los roles
  async obtenerRoles(): Promise<Rol[]> {
  const { data, error } = await this.supabase
    .rpc('obtener_roles');

  if (error) throw error;
  return data ?? [];
}

  // Obtener todos los permisos disponibles
  async obtenerPermisos(): Promise<Permiso[]> {
  const { data, error } = await this.supabase
    .rpc('obtener_permisos');

  if (error) throw error;
  return data ?? [];
}

  // Obtener los permisos de un rol
  async obtenerPermisosDeRol(nombreRol: string): Promise<string[]> {
  const { data, error } = await this.supabase
    .rpc('obtener_permisos_de_rol', {
      p_nombre_rol: nombreRol
    });

  if (error) throw error;
  return (data ?? []).map((item: { permiso: string }) => item.permiso);
}
  async probarLectura() {
  try {
    const roles = await this.obtenerRoles();
    const permisos = await this.obtenerPermisos();

    console.log('Roles disponibles:', roles);
    console.log('Permisos disponibles:', permisos);

  } catch (error) {
    console.error('Error al consultar roles y permisos:', error);
  }
}
// Crear un rol personalizado
async crearRol(nombre: string, descripcion: string) {
  const { data, error } = await this.supabase.rpc('crear_rol', {
    p_nombre: nombre,
    p_descripcion: descripcion
  });

  if (error) throw error;

  return data;
}

// Configurar los permisos de un rol
async configurarPermisos(
  nombreRol: string,
  permisos: string[]
) {
  const { data, error } = await this.supabase.rpc(
    'configurar_permisos_rol',
    {
      p_rol: nombreRol,
      p_permisos: permisos
    }
  );

  if (error) throw error;

  return data;
}
async obtenerUsuariosParaRoles(): Promise<UsuarioRol[]> {
  const { data, error } = await this.supabase
    .rpc('obtener_usuarios_para_roles');

  if (error) throw error;
  return (data ?? []) as UsuarioRol[];
}

async asignarRol(usuarioId: string, rol: string) {
  const { data, error } = await this.supabase
    .rpc('asignar_rol_usuario', {
      p_usuario_id: usuarioId,
      p_rol: rol
    });

  if (error) throw error;
  return data;
}
}
