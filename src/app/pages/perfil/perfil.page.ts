import { Component, effect, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { CabeceraComponent } from '../../components/cabecera/cabecera.component';
import { PerfilService, datosIniciales, fechaLocal, Mesa } from '../../services/perfil';
import { CarritoService } from '../../services/carrito';

@Component({
  selector: 'app-perfil',
  imports: [CabeceraComponent, IonContent, FormsModule, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './perfil.page.html',
  styleUrl: './perfil.page.scss'
})
export class PerfilPage {
  readonly perfil = inject(PerfilService);
  readonly carrito = inject(CarritoService);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  readonly tabs = ['Favoritos','Pedidos','Reservas','Club Origen','Mis datos','Preferencias'];
  readonly hoy = fechaLocal;
  readonly mensaje = signal('');
  readonly ocupado = signal(false);
  readonly foto = signal('');
  tab = 'Favoritos';
  registro = false;
  nombre = '';
  correo = '';
  clave = '';
  nueva = '';
  datos = {...datosIniciales};
  edicion?: Mesa & {id: string};

  constructor() {
    effect(() => {
      if (!this.perfil.usuario()) {
        this.datos = {...datosIniciales};
        this.foto.set('');
        this.edicion = undefined;
        this.clave = this.nueva = this.correo = this.nombre = '';
        this.tab = 'Favoritos';
        this.registro = false;
      }
    });
  }

  ionViewWillEnter() { this.abrir(this.tab); }

  abrir(tab: string) {
    this.tab = tab;
    this.mensaje.set('');
    this.nueva = this.clave = '';
    this.edicion = undefined;
    this.datos = {...(this.perfil.usuario()?.datos ?? datosIniciales)};
    this.foto.set(this.datos.foto);
  }

  async ejecutar(fn: () => unknown, ok = '') {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.mensaje.set('');
    try {
      await fn();
      this.mensaje.set(ok);
    } catch (e) {
      this.mensaje.set(e instanceof Error ? e.message : 'No se pudo completar la operación.');
    } finally { this.ocupado.set(false); }
  }

  acceder() {
    return this.ejecutar(async () => {
      await this.perfil.acceder(this.correo, this.clave, this.registro ? this.nombre : undefined);
      this.abrir('Favoritos');
      this.correo = this.nombre = '';
      const destino = this.ruta.snapshot.queryParamMap.get('volver');
      const favorito = Number(this.ruta.snapshot.queryParamMap.get('favorito'));
      if (destino === 'pedidos' && this.perfil.existe(favorito) &&
          !this.perfil.usuario()?.favoritos.includes(favorito)) this.perfil.favorito(favorito);
      if (destino === 'pedidos' || destino === 'reservas') {
        await this.router.navigateByUrl('/'+destino, {replaceUrl:true});
      }
    });
  }

  seleccionar(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!['image/jpeg','image/webp','image/png'].includes(file.type) || file.size > 400000) {
      this.mensaje.set('Elige una imagen JPG, PNG o WebP de hasta 400 kB.');
      return;
    }
    const lector = new FileReader();
    const borrador = this.datos;
    lector.onload = () => {
      if (borrador === this.datos) this.foto.set(String(lector.result));
    };
    lector.readAsDataURL(file);
  }

  guardar() {
    this.ejecutar(() => this.perfil.guardar({...this.datos, foto:this.foto()}), 'Cambios guardados.');
  }

  cambiarClave() {
    this.ejecutar(async () => {
      await this.perfil.password(this.clave, this.nueva);
      this.clave = this.nueva = '';
    }, 'Contraseña actualizada.');
  }

  editar(mesa: Mesa & {id:string}) { this.edicion = {...mesa}; }

  actualizar() {
    this.ejecutar(() => {
      if (this.edicion) this.perfil.reservar(this.edicion, this.edicion.id);
      this.edicion = undefined;
    }, 'Reserva actualizada y pendiente de confirmación.');
  }

  cancelar(id: string) {
    if (confirm('¿Cancelar esta reserva?')) this.ejecutar(() => {
      this.perfil.cancelar(id);
      this.edicion = undefined;
    }, 'Reserva cancelada.');
  }
}
