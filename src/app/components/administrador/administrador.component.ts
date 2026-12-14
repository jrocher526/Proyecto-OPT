import { clavePanel } from '@panel-config';
import { PerfilService, estados } from '../../services/perfil';
import { Component, inject, InjectionToken, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Plato } from '../../models/plato';
import { PlatosService } from '../../services/platos';

export const CLAVE_PANEL = new InjectionToken<string>('Clave de demo', { factory: () => clavePanel });

@Component({
  selector: 'app-administrador',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './administrador.component.html',
  styleUrls: ['./administrador.component.scss']
})
export class AdministradorComponent {
  readonly perfil = inject(PerfilService);
  readonly estados = estados;
  seccion = 'Carta';

  gestionar(accion: () => void) {
    try {
      accion();
      this.error.set('');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  }

  readonly cerrar = output<void>();
  readonly carta = inject(PlatosService);
  readonly acceso = signal(false);
  readonly error = signal('');
  private readonly claveDemo = inject(CLAVE_PANEL);
  clave = '';
  busqueda = '';
  aviso = '';
  borrador: Plato | null = null;
  pendiente: Plato | null = null;

  get resultados(): Plato[] {
    const texto = this.busqueda.trim().toLowerCase();
    return this.carta.getPlatos().filter(p => p.nombre.toLowerCase().includes(texto));
  }

  entrar(): void {
    if (!this.claveDemo) { this.error.set('Panel de demostración sin configurar.'); return; }
    this.acceso.set(this.clave === this.claveDemo);
    this.clave = '';
    this.error.set(this.acceso() ? '' : 'Contraseña incorrecta. Inténtalo de nuevo.');
  }

  editar(plato?: Plato): void {
    this.cancelar();
    this.borrador = plato ? { ...plato } : {
      id: 0, nombre: '', descripcion: '', precio: 0,
      imagen: 'assets/platos/principal.jpg', destacado: false
    };
  }

  cancelar(): void {
    this.aviso = '';
    this.error.set('');
    this.borrador = null;
    this.pendiente = null;
  }

  guardar(): void {
    if (!this.acceso() || !this.borrador) return;
    const p = this.borrador;
    try {
      this.carta.guardar(p);
      this.cancelar();
      this.busqueda = '';
      this.aviso = p.id ? 'Cambios guardados.' : 'Plato añadido a la carta.';
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo guardar el plato.');
    }
  }

  eliminar(): void {
    if (!this.acceso() || !this.pendiente) return;
    try {
      this.carta.eliminar(this.pendiente.id);
      this.cancelar();
      this.aviso = 'Plato eliminado de la carta.';
    } catch {
      this.error.set('No se pudo eliminar el plato. Comprueba el almacenamiento del navegador.');
    }
  }
}
