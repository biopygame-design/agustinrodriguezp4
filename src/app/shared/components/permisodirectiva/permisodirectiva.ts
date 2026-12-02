
import {
  Directive,
  effect,
  inject,
  Input,
  signal,
  TemplateRef,
  ViewContainerRef
} from '@angular/core';

import { AuthService } from '../../../core/service/authservice/authservice';

@Directive({
  selector: '[appPermiso]',
  standalone: true
})
export class PermisoDirectiva {
  private templateRef = inject(TemplateRef<unknown>);
  private viewContainer = inject(ViewContainerRef);
  private authService = inject(AuthService);

  private permisoRequerido = signal<string>('');

  @Input() set appPermiso(permiso: string) {
    this.permisoRequerido.set(permiso);
  }

  constructor() {
    effect(() => {
      const permiso = this.permisoRequerido();
      const permitido = this.authService.tienePermiso(permiso);

      this.viewContainer.clear();

      if (permitido) {
        this.viewContainer.createEmbeddedView(this.templateRef);
      }
    });
  }
}
