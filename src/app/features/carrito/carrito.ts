
import { Component, inject, signal, computed } from '@angular/core';
import { ServicioCarrito } from '../../core/service/servicio-carrito/servicio-carrito';
import { AuthService } from '../../core/service/authservice/authservice';
import { ButacasService } from '../../service/butacas-service/butacas-service';
import { UpperCasePipe, CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Candyservice } from '../../service/candyservice/candyservice';
import jsPDF from 'jspdf';

@Component({
  imports: [CommonModule, FormsModule, UpperCasePipe],
  selector: 'app-carrito',
  styleUrl: './carrito.css',
  templateUrl: './carrito.html',
})
export class Carrito {
  cartService = inject(ServicioCarrito);
  authService = inject(AuthService);
  butacasService = inject(ButacasService);
  candysercive = inject(Candyservice);

  usarCredito = signal<boolean>(false);
  usuarioActual = this.authService.currentUserData;

  tieneCredito = computed(() => (this.usuarioActual()?.credito || 0) > 0);
  creditoDisponible = computed(() => this.usuarioActual()?.credito || 0);

  creditoAUsar = computed(() => {
    if (!this.usarCredito()) return 0;

    const creditoDisponible = this.usuarioActual()?.credito || 0;
    const totalCarrito = this.cartService.precioFinal();

    return Math.min(creditoDisponible, totalCarrito);
  });

  totalConCredito = computed(() => {
    return Math.max(
      0,
      this.cartService.precioFinal() - this.creditoAUsar()
    );
  });

  async finalizarCompra() {
    const items = this.cartService.items();

    if (items.length === 0) return;

    const usuario = this.usuarioActual();

    if (!usuario?.id) {
      alert('Debés iniciar sesión para realizar una compra.');
      return;
    }

    const userId = usuario.id;

    // 1. VALIDAR EDAD ANTES DE PROCESAR LA COMPRA

    for (const item of items) {
      const edadMinimaRequerida =
        Number(item.detalles?.edadMinima) || 0;

      if (item.tipo === 'entrada' && edadMinimaRequerida > 0) {
        const fechaNacimiento = usuario.fecha_nacimiento;

        if (!fechaNacimiento) {
          alert(
            'Tu cuenta no tiene una fecha de nacimiento registrada.'
          );
          return;
        }

        const hoy = new Date();
        const nacimiento = new Date(fechaNacimiento);

        if (isNaN(nacimiento.getTime())) {
          alert('Formato de fecha de nacimiento inválido.');
          return;
        }

        let edad =
          hoy.getFullYear() - nacimiento.getFullYear();

        const mes = hoy.getMonth() - nacimiento.getMonth();

        if (
          mes < 0 ||
          (mes === 0 && hoy.getDate() < nacimiento.getDate())
        ) {
          edad--;
        }

        if (edad < edadMinimaRequerida) {
          alert(
            `No podés comprar esta entrada. ` +
            `La película requiere ${edadMinimaRequerida} años ` +
            `y tenés ${edad}.`
          );
          return;
        }
      }
    }

    // 2. PROCESAR PRIMERO LAS ENTRADAS

    const entradasProcesadas: any[] = [];

    for (const item of items) {
      if (
        item.tipo === 'entrada' &&
        item.detalles?.idsButacas
      ) {
        const codigoReserva =
          'CINE-UTN-' +
          Math.floor(100000 + Math.random() * 900000);

        const fechaHoraFuncion =
          item.detalles.fecha && item.detalles.horario
            ? `${item.detalles.fecha} ${item.detalles.horario}`
            : undefined;

        const resultado =
          await this.butacasService.confirmarCompraYOcuparButacas(
            item.detalles.idsButacas,
            userId,
            Number(item.detalles.funcionId),
            codigoReserva,
            item.detalles.nombresButacas || '',
            item.precio,
            fechaHoraFuncion
          );

        // SI FALLA UNA ENTRADA, DETENER TODO

        if (!resultado?.exito) {
          alert(
            resultado?.mensaje ||
            'No se pudo completar la compra. No se procesaron los demás pagos.'
          );
          return;
        }

        entradasProcesadas.push({
          item,
          codigoReserva,
          entradaId: resultado.entradaId
        });
      }
    }

    // 3. PROCESAR VENTAS DE CANDY

    const entradaCarrito = items.find(
      item => item.tipo === 'entrada'
    );

    for (const item of items) {
      if (
        item.tipo === 'candy' ||
        item.tipo === 'producto'
      ) {
        await this.candysercive.registrarVentaCandy(
          item.nombre || item.titulo,
          item.cantidad || 1,
          userId,
          Number(item.precio || 0),
          entradaCarrito?.detalles?.funcionId
        );
      }
    }

    // 4. ASOCIAR CANDY CON LAS ENTRADAS

    for (const entrada of entradasProcesadas) {
      for (const candy of items) {
        if (
          candy.tipo === 'candy' ||
          candy.tipo === 'producto'
        ) {
          const { error } =
            await this.candysercive['supabaseClient']
              .from('detalle_ventas_candy')
              .update({
                entrada_id: entrada.entradaId,
                funcion_id: Number(
                  entrada.item.detalles.funcionId
                )
              })
              .eq('usuario_id', userId)
              .eq(
                'nombre_producto',
                candy.nombre || candy.titulo
              )
              .is('entrada_id', null);

          if (error) {
            console.error(
              'Error al asociar Candy con la entrada:',
              error
            );
          }
        }
      }
    }

    // 5. DESCONTAR CRÉDITO

    const montoCredito = this.creditoAUsar();

    if (montoCredito > 0) {
      await this.authService.gastarCredito(montoCredito);
    }

    // 6. GENERAR COMPROBANTES PDF

    for (const entrada of entradasProcesadas) {
      await this.generarComprobantePDF(
        entrada.item,
        usuario,
        entrada.codigoReserva,
        entrada.item.detalles.nombresButacas || '',
        this.totalConCredito()
      );
    }

    // 7. PROCESAR CANJE DE PUNTOS

    for (const item of items) {
      if (
        item.tipo === 'combo_canje' &&
        item.puntosNecesarios
      ) {
        const puntosNuevos =
          (usuario.puntos || 0) -
          (item.puntosNecesarios * item.cantidad);

        await this.authService.actualizarPuntosUsuario(
          puntosNuevos
        );
      }
    }

    // 8. SUMAR PUNTOS POR LA COMPRA

    const puntosGanados = Math.floor(
      this.totalConCredito() * 0.10
    );

    if (
      this.authService.currentUser() &&
      this.totalConCredito() > 0
    ) {
      await this.authService.sumarPuntos(puntosGanados);
    }

    // 9. UTILIZAR CUPÓN

    if (this.authService.tieneDescuentoPrimeraCompra) {
      await this.authService.usarCuponPrimeraCompra();
    }

    // 10. FINALIZAR

    alert(
      `¡Compra procesada con éxito!` +
      (montoCredito > 0
        ? ` (Se usaron $${montoCredito} de tu crédito)`
        : '')
    );

    this.cartService.vaciarCarrito();
    this.cartService.limpiarPromoTrasCompra();
    this.usarCredito.set(false);
  }

  private async convertirImagenABase64(
    url: string
  ): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onloadend = () =>
        resolve(reader.result as string);

      reader.onerror = reject;

      reader.readAsDataURL(blob);
    });
  }

  private async generarComprobantePDF(
    item: any,
    usuario: any,
    codigoReserva: string,
    nombresButacas: string,
    totalPagar: number
  ) {
    const doc = new jsPDF();

    const fechaActual = new Date().toLocaleDateString();

    const urlAPIQR =
      `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(codigoReserva)}`;

    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, 210, 35, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text(
      'COMPROBANTE DE ENTRADA - CINE UTN',
      15,
      22
    );

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(12);

    doc.text(
      `Código de Reserva: ${codigoReserva}`,
      15,
      50
    );

    doc.text(
      `Fecha de Emisión: ${fechaActual}`,
      15,
      60
    );

    doc.text(
      `Cliente: ${usuario?.nombre || 'Invitado'} ${usuario?.apellido || ''}`,
      15,
      70
    );

    doc.line(15, 80, 195, 80);

    doc.setFontSize(14);
    doc.text('Detalle de la Función:', 15, 95);

    doc.setFontSize(11);

    doc.text(
      `Asientos Seleccionados: ${nombresButacas}`,
      15,
      105
    );

    doc.text(
      `Formato: ${item.detalles?.formato || '2D'}`,
      15,
      115
    );

    doc.text(
      `Horario: ${item.detalles?.horario || '--'}`,
      15,
      125
    );

    doc.setFont('helvetica', 'bold');

    doc.text(
      `TOTAL PAGADO: $${totalPagar}`,
      15,
      145
    );

    doc.setFont('helvetica', 'normal');

    try {
      const qrBase64 =
        await this.convertirImagenABase64(urlAPIQR);

      doc.addImage(
        qrBase64,
        'PNG',
        135,
        90,
        50,
        50
      );

      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);

      doc.text(
        'Presentá este QR en boletería',
        135,
        145
      );

    } catch (e) {
      console.error(
        'No se pudo cargar el QR en el PDF',
        e
      );
    }

    doc.setFontSize(10);
    doc.setTextColor(150, 150, 150);

    doc.text(
      '¡Gracias por elegirnos! Disfrutá de tu función.',
      15,
      180
    );

    doc.save(`Entrada_${codigoReserva}.pdf`);
  }
}
