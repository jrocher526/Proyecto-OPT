import { computed, inject, Injectable, signal } from '@angular/core';
import { CarritoService, ProductoCarrito } from './carrito';
import { PlatosService } from './platos';

export const datosIniciales = {
  nombre: '', correo: '', telefono: '', direccion: '', foto: '', nacimiento: '',
  alergias: '', preferencias: '', notificaciones: true
};
type Datos = typeof datosIniciales;
export interface Mesa {
  nombre: string; correo: string; fecha: string; hora: string; personas: number;
}
interface Reserva extends Mesa {
  id: string; estado: 'Pendiente' | 'Confirmada' | 'Cancelada';
}
export const estados = ['Pendiente', 'En preparación', 'En camino', 'Entregado'] as const;
interface Pedido {
  id: string; fecha: number; lineas: ProductoCarrito[]; total: number;
  descuento: number; estado: typeof estados[number]; direccion: string; telefono: string;
}
interface Cliente {
  id: string; datos: Datos; activo: boolean; favoritos: number[];
  pedidos: Pedido[]; reservas: Reserva[]; avisos: string[]; regalos: number[];
}
interface Cuenta extends Cliente { sal: string; hash: string }
const clave = 'origen.cuentas.v1';
const sesion = 'origen.sesion';

async function derivar(password: string, sal: string) {
  if (!crypto.subtle) throw Error('Abre la aplicación por HTTPS o localhost.');
  const encoder = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: encoder.encode(sal), iterations: 600000, hash: 'SHA-256'
  }, base, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

function leer(): Cuenta[] {
  const cuentas = JSON.parse(localStorage.getItem(clave) ?? '[]');
  if (!Array.isArray(cuentas)) throw Error('Datos de perfil no disponibles.');
  return cuentas;
}

function puntosGanados(c: Cliente) {
  return c.regalos.length * 50 + c.pedidos.reduce((n,p) =>
    n + (p.estado === 'Entregado' ? Math.floor(p.total) : 0), 0);
}

function saldo(c: Cliente) {
  return puntosGanados(c) - 100 * c.pedidos.filter(p => p.descuento > 0).length;
}

export function fechaLocal(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}

@Injectable({providedIn: 'root'})
export class PerfilService {
  private carrito = inject(CarritoService);
  private carta = inject(PlatosService);
  private cuentas = signal<Cuenta[]>([]);
  private id = signal<string | null>(null);
  readonly clientes = computed<Cliente[]>(() => this.cuentas().map(({hash, sal, ...cliente}) => cliente));
  readonly usuario = computed(() => this.clientes().find(c => c.activo && c.id === this.id()));
  readonly favoritos = computed(() => this.carta.getPlatos().filter(p => this.usuario()?.favoritos.includes(p.id)));
  readonly acumulados = computed(() => {
    const c = this.usuario();
    return c ? puntosGanados(c) : 0;
  });
  readonly puntos = computed(() => {
    const c = this.usuario();
    return c ? saldo(c) : 0;
  });

  constructor() {
    try {
      this.cuentas.set(leer());
      this.id.set(sessionStorage.getItem(sesion));
    } catch { /* La carta sigue disponible si el almacenamiento está bloqueado. */ }
  }

  private actualizar(accion: (lista: Cuenta[]) => void) {
    const lista = leer();
    accion(lista);
    try { localStorage.setItem(clave, JSON.stringify(lista)); }
    catch { throw Error('No se pudo guardar. Comprueba el espacio disponible.'); }
    this.cuentas.set(lista);
  }

  private cambiar(accion: (c: Cuenta) => void, id = this.id(), admin = false) {
    this.actualizar(lista => {
      const c = lista.find(x => x.id === id);
      if (!c || (!admin && !c.activo)) throw Error('Vuelve a iniciar sesión.');
      accion(c);
    });
  }

  private validar(datos: Datos, lista: Cuenta[], id?: string) {
    const correo = datos.correo.trim().toLowerCase();
    const nombre = datos.nombre.trim();
    if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw Error('Revisa el nombre y el correo.');
    if (lista.some(c => c.id !== id && c.datos.correo === correo)) throw Error('Ese correo ya está registrado.');
    if (datos.nacimiento > fechaLocal()) throw Error('Fecha de nacimiento no válida.');
    return {...datos, nombre, correo};
  }

  async acceder(correo: string, password: string, nombre?: string) {
    if (this.usuario()) throw Error('Ya hay una sesión abierta.');
    let id: string;
    if (nombre !== undefined) {
      if (password.length < 8) throw Error('Usa al menos 8 caracteres.');
      const sal = crypto.randomUUID();
      const hash = await derivar(password, sal);
      id = crypto.randomUUID();
      this.actualizar(lista => lista.push({
        id, sal, hash, datos: this.validar({...datosIniciales, nombre, correo}, lista),
        activo: true, favoritos: [], pedidos: [], reservas: [], avisos: [], regalos: []
      }));
    } else {
      const lista = leer();
      const c = lista.find(x => x.datos.correo === correo.trim().toLowerCase());
      if (!c || !c.activo || await derivar(password, c.sal) !== c.hash) throw Error('No se pudo acceder. Revisa tus datos o consulta al administrador.');
      this.cuentas.set(lista);
      id = c.id;
    }
    sessionStorage.setItem(sesion, id);
    this.id.set(id);
  }

  salir() {
    this.id.set(null);
    this.carrito.vaciar();
    sessionStorage.removeItem(sesion);
  }

  guardar(datos: Datos) {
    this.actualizar(lista => {
      const c = lista.find(x => x.id === this.id() && x.activo);
      if (!c) throw Error('Sesión no disponible.');
      c.datos = this.validar(datos, lista, c.id);
      if (!datos.notificaciones) c.avisos = [];
    });
  }

  async password(actual: string, nueva: string) {
    const c = this.cuentas().find(x => x.id === this.id());
    if (!c || await derivar(actual, c.sal) !== c.hash) throw Error('Contraseña actual incorrecta.');
    if (nueva.length < 8) throw Error('Usa 8 caracteres como mínimo.');
    const sal = crypto.randomUUID();
    const hash = await derivar(nueva, sal);
    this.cambiar(usuario => {
      if (usuario.id !== c.id || usuario.hash !== c.hash) throw Error('Vuelve a iniciar sesión.');
      Object.assign(usuario, {sal, hash});
    });
  }

  existe(id: number) { return !!this.carta.getPlatoPorId(id); }

  favorito(id: number) {
    this.cambiar(c => c.favoritos = c.favoritos.includes(id)
      ? c.favoritos.filter(n => n !== id) : [...c.favoritos, id]);
  }

  pedir(canjear: boolean) {
    const total = Number(this.carrito.getTotal().toFixed(2));
    if (!(total > 0)) throw Error('Añade algún plato.');
    this.cambiar(c => {
      if (canjear && (saldo(c) < 100 || total < 5)) throw Error('No se puede aplicar el descuento.');
      const descuento = canjear ? 5 : 0;
      c.pedidos.unshift({id: crypto.randomUUID(), fecha: Date.now(), estado: 'Pendiente',
        lineas: structuredClone(this.carrito.getProductos()), descuento,
        direccion: c.datos.direccion, telefono: c.datos.telefono,
        total: Number((total - descuento).toFixed(2))});
    });
    this.carrito.vaciar();
  }

  repetir(pedido: Pedido) {
    const disponibles = pedido.lineas.map(l => ({...l, actual: this.carta.getPlatoPorId(l.plato.id)}));
    if (disponibles.some(l => !l.actual)) throw Error('Hay platos que ya no están disponibles. Elige otros en Carta.');
    for (const l of disponibles) if (l.actual) this.carrito.agregarPlato(l.actual, l.cantidad, l.observaciones);
  }

  futura(r: Reserva) {
    return r.estado !== 'Cancelada' && Date.parse(r.fecha+'T'+r.hora) > Date.now();
  }

  reservar(mesa: Mesa, id?: string) {
    const {fecha, hora, personas} = mesa;
    if (!mesa.nombre.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mesa.correo.trim())) throw Error('Revisa el nombre y el correo.');
    if (!Number.isSafeInteger(personas) || personas < 1) throw Error('Indica el número de personas.');
    if (!(Date.parse(fecha+'T'+hora) > Date.now())) throw Error('Elige una fecha y hora futuras.');
    if (!(hora >= '13:00' && hora <= '16:00' || hora >= '20:00' && hora <= '23:30')) throw Error('Horario de 13:00 a 16:00 y de 20:00 a 23:30.');
    this.cambiar(c => {
      const anterior = c.reservas.find(r => r.id === id);
      if (id && (!anterior || !this.futura(anterior))) throw Error('Esta reserva ya no admite cambios.');
      if (c.reservas.some(r => r.id !== id && r.fecha === fecha && r.hora === hora && r.estado !== 'Cancelada')) throw Error('Ya tienes una reserva a esa hora.');
      const reserva: Reserva = {...mesa, id: id ?? crypto.randomUUID(), estado:'Pendiente'};
      if (anterior) Object.assign(anterior, reserva);
      else c.reservas.unshift(reserva);
    });
  }

  cancelar(id: string) {
    this.cambiar(c => {
      const r = c.reservas.find(x => x.id === id);
      if (!r || !this.futura(r)) throw Error('No se puede cancelar esta reserva.');
      r.estado = 'Cancelada';
    });
  }

  cumple(c: Cliente) {
    return c.datos.nacimiento.slice(5) === fechaLocal().slice(5) && !c.regalos.includes(new Date().getFullYear());
  }

  regalo() {
    this.cambiar(c => {
      if (!this.cumple(c)) throw Error('Regalo no disponible.');
      c.regalos.push(new Date().getFullYear());
    });
  }

  limpiar() { this.cambiar(c => c.avisos = []); }

  activar(id: string, activo: boolean) {
    this.cambiar(c => c.activo = activo, id, true);
    if (!activo && id === this.id()) this.salir();
  }

  gestionar(id: string, registro: string, accion: 'avanzar'|'confirmar'|'cancelar') {
    this.cambiar(c => {
      let aviso: string;
      if (accion === 'avanzar') {
        const p = c.pedidos.find(x => x.id === registro);
        if (!p || p.estado === 'Entregado') throw Error('Pedido ya finalizado.');
        p.estado = estados[estados.indexOf(p.estado)+1];
        aviso = 'Pedido del '+new Date(p.fecha).toLocaleString('es')+' · '+p.estado;
      } else {
        const r = c.reservas.find(x => x.id === registro);
        if (!r || !this.futura(r)) throw Error('Reserva no disponible.');
        r.estado = accion === 'confirmar' ? 'Confirmada' : 'Cancelada';
        aviso = 'Reserva del '+r.fecha+' a las '+r.hora+' · '+r.estado;
      }
      if (c.datos.notificaciones) c.avisos = [aviso, ...c.avisos].slice(0,10);
    }, id, true);
  }
}
