
import { Routes } from '@angular/router';

import { Moviedetails } from './features/moviedetails/moviedetails';
import { Home } from './features/peliculas/home/home';
import { Homec } from './candy/home/homec';
import { Register } from './features/auth/register/register';
import { Login } from './features/auth/login/login';
import { AgregarPelicula } from './features/agregar-pelicula/agregar-pelicula';
import { Butacas } from './features/butacas/butacas';
import { CrearFuncionComponent } from './features/crear-funcion-component/crear-funcion-component';
import { ValidarEntrada } from './features/validar-entrada/validar-entrada';
import { PeliculasPreventa } from './features/peliculas-preventa/peliculas-preventa';
import { Carrito } from './features/carrito/carrito';
import { GenerarPromos } from './features/generar-promos/generar-promos';
import { Listapromos } from './features/listapromos/listapromos';
import { Perfilcompras } from './features/perfilcompras/perfilcompras';
import { CrearCandy } from './features/crear-candy/crear-candy';
import { Adminlogs } from './features/adminlogs/adminlogs';
import { AdminEstadisticas } from './features/admin-estadisticas/admin-estadisticas';
import { Modificarpelicula } from './features/modificarpelicula/modificarpelicula';
import { AdministrarPropuestas } from './features/administrar-propuestas/administrar-propuestas';
import { AdministrarRoles } from './pages/admin/administrar-roles/administrar-roles';

import { AuthAdminGuard } from './core/guards/auth-admin-guard/auth-admin-guard';
import { permisoGuard } from './core/guards/permiso-guard/permiso-guard';

export const routes: Routes = [

  // Páginas públicas
  { path: 'inicio', component: Home, pathMatch: 'full' },
  { path: 'pelicula/:id', component: Moviedetails },
  { path: 'candys', component: Homec, pathMatch: 'full' },
  { path: 'registrarse', component: Register, pathMatch: 'full' },
  { path: 'iniciar', component: Login, pathMatch: 'full' },

  // Películas
  {
    path: 'agregar',
    component: AgregarPelicula,
    canActivate: [permisoGuard],
    data: { permiso: 'peliculas.crear' }
  },
  {
    path: 'modificarpelicula',
    component: Modificarpelicula,
    canActivate: [permisoGuard],
    data: { permiso: 'peliculas.editar' }
  },

  // Funciones y entradas
  {
    path: 'crearfuncion',
    component: CrearFuncionComponent,
    canActivate: [AuthAdminGuard]
  },
  {
    path: 'validar',
    component: ValidarEntrada,
    canActivate: [permisoGuard],
    data: { permiso: 'funciones.ver' }
  },

  // Candy
  {
    path: 'crearcandy',
    component: CrearCandy,
    canActivate: [permisoGuard],
    data: { permiso: 'candys.crear' }
  },

  // Administración
  {
    path: 'crear-promos',
    component: GenerarPromos,
    canActivate: [AuthAdminGuard]
  },
  {
    path: 'adminlogs',
    component: Adminlogs,
    canActivate: [AuthAdminGuard]
  },
  {
    path: 'adminestadisticas',
    component: AdminEstadisticas,
    canActivate: [permisoGuard],
    data: { permiso: 'reportes.ver' }
  },
  {
    path: 'administar-usuarios',
    component: AdministrarRoles,
    canActivate: [permisoGuard],
    data: { permiso: 'usuarios.ver' }
  },

  // Compra y navegación general
  { path: 'butacas', component: Butacas },
  { path: 'butacas/:id', component: Butacas },

  // Preventas públicas: no requieren iniciar sesión
  { path: 'preventa', component: PeliculasPreventa },

  { path: 'carrito', component: Carrito, pathMatch: 'full' },
  { path: 'promos', component: Listapromos, pathMatch: 'full' },
  { path: 'usuario', component: Perfilcompras, pathMatch: 'full' },

  {
    path: 'proponer-pelicula',
    loadComponent: () =>
      import('./features/crear-porpuesta/crear-porpuesta')
        .then((m) => m.CrearPropuesta)
  },

  {
    path: 'admin/propuestas',
    component: AdministrarPropuestas,
    canActivate: [AuthAdminGuard]
  }
];
