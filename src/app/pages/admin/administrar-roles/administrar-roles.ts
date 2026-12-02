
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Permiso, Rol, RolesService,UsuarioRol } from '../../../core/service/roleservice/roleservice';
@Component({
  selector: 'app-administrar-roles',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './administrar-roles.html',
  styleUrl: './administrar-roles.css'
})
export class AdministrarRoles implements OnInit {

  private rolesService = inject(RolesService);

  roles = signal<Rol[]>([]);
  permisos = signal<Permiso[]>([]);
  permisosPorRol = signal<Record<string, string[]>>({});

  cargando = signal(true);
  error = signal<string | null>(null);
  nombreNuevoRol = signal('');
descripcionNuevoRol = signal('');
permisosSeleccionados = signal<string[]>([]);
guardando = signal(false);
mensaje = signal<string | null>(null);

usuarios = signal<UsuarioRol[]>([]);
usuarioSeleccionado = signal('');
rolSeleccionado = signal('');

asignando = signal(false);
mensajeAsignacion = signal<string | null>(null);

  async ngOnInit() {
    await this.cargarDatos();
    await this.cargarUsuarios();
  }

  async cargarDatos() {
    this.cargando.set(true);
    this.error.set(null);

    try {
      const [roles, permisos] = await Promise.all([
        this.rolesService.obtenerRoles(),
        this.rolesService.obtenerPermisos()
      ]);

      const resultados = await Promise.all(
        roles.map(async rol => ({
          nombre: rol.nombre,
          permisos: await this.rolesService.obtenerPermisosDeRol(rol.nombre)
        }))
      );

      const mapa: Record<string, string[]> = {};

      resultados.forEach(resultado => {
        mapa[resultado.nombre] = resultado.permisos;
      });

      this.roles.set(roles);
      this.permisos.set(permisos);
      this.permisosPorRol.set(mapa);

    } catch (error: any) {
      console.error('Error al cargar roles:', error);
      this.error.set(error.message || 'No se pudieron cargar los roles.');
    } finally {
      this.cargando.set(false);
    }
  }
  actualizarNombre(nombre: string) {
  this.nombreNuevoRol.set(nombre);
}

actualizarDescripcion(descripcion: string) {
  this.descripcionNuevoRol.set(descripcion);
}

alternarPermiso(clave: string, seleccionado: boolean) {
  const actuales = this.permisosSeleccionados();

  if (seleccionado) {
    this.permisosSeleccionados.set([...actuales, clave]);
  } else {
    this.permisosSeleccionados.set(
      actuales.filter(p => p !== clave)
    );
  }
}

async crearRol() {
  const nombre = this.nombreNuevoRol().trim().toLowerCase();
  const descripcion = this.descripcionNuevoRol().trim();

  if (!nombre) {
    this.mensaje.set('Ingresá un nombre para el rol.');
    return;
  }

  this.guardando.set(true);
  this.mensaje.set(null);

  try {
    await this.rolesService.crearRol(nombre, descripcion);

    if (this.permisosSeleccionados().length > 0) {
      await this.rolesService.configurarPermisos(
        nombre,
        this.permisosSeleccionados()
      );
    }

    this.mensaje.set('Rol creado correctamente.');

    this.nombreNuevoRol.set('');
    this.descripcionNuevoRol.set('');
    this.permisosSeleccionados.set([]);

    await this.cargarDatos();

  } catch (error: any) {
    console.error(error);
    this.mensaje.set(error.message || 'No se pudo crear el rol.');
  } finally {
    this.guardando.set(false);
  }
}
async cargarUsuarios() {
  try {
    const usuarios = await this.rolesService.obtenerUsuariosParaRoles();
    this.usuarios.set(usuarios);
  } catch (error: any) {
    console.error('Error al cargar usuarios:', error);
    this.mensajeAsignacion.set(
      error.message || 'No se pudieron cargar los usuarios.'
    );
  }
}

actualizarUsuario(id: string) {
  this.usuarioSeleccionado.set(id);

  const usuario = this.usuarios().find(u => u.id === id);
  this.rolSeleccionado.set(usuario?.rol_actual ?? '');
}

actualizarRol(rol: string) {
  this.rolSeleccionado.set(rol);
}

async asignarRol() {
  const usuarioId = this.usuarioSeleccionado();
  const rol = this.rolSeleccionado();

  if (!usuarioId || !rol) {
    this.mensajeAsignacion.set('Seleccioná un usuario y un rol.');
    return;
  }

  this.asignando.set(true);
  this.mensajeAsignacion.set(null);

  try {
    await this.rolesService.asignarRol(usuarioId, rol);

    this.mensajeAsignacion.set('Rol asignado correctamente.');
    await this.cargarUsuarios();
    await this.cargarDatos();
  } catch (error: any) {
    console.error('Error al asignar rol:', error);
    this.mensajeAsignacion.set(
      error.message || 'No se pudo asignar el rol.'
    );
  } finally {
    this.asignando.set(false);
  }
}
}
