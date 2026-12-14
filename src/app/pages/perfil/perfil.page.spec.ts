import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PerfilPage } from './perfil.page';
import { PerfilService, fechaLocal } from '../../services/perfil';
import { CarritoService } from '../../services/carrito';
import { PlatosService } from '../../services/platos';

describe('Mi perfil', () => {
  let s: PerfilService;
  beforeEach(async () => {
    localStorage.removeItem('origen.cuentas.v1');
    sessionStorage.removeItem('origen.sesion');
    if (!crypto.subtle) {
      const node = await vi.importActual<{webcrypto: Crypto}>('node:crypto');
      vi.stubGlobal('crypto', node.webcrypto);
    }
    TestBed.configureTestingModule({providers:[provideRouter([])]});
    s = TestBed.inject(PerfilService);
    await s.acceder('uno@example.com','prueba123','Ana');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.removeItem('origen.cuentas.v1');
    sessionStorage.removeItem('origen.sesion');
  });

  it('muestra las secciones y permite quitar un favorito desde la página', async () => {
    s.favorito(TestBed.inject(PlatosService).getPlatos()[0].id);
    const f = TestBed.createComponent(PerfilPage);
    f.detectChanges();
    await f.whenStable();
    const root: HTMLElement = f.nativeElement;
    root.querySelectorAll('article button')[1].dispatchEvent(new Event('click'));
    expect(s.favoritos()).toHaveLength(0);
    for (const tab of f.componentInstance.tabs) {
      const botones = Array.from(root.querySelectorAll<HTMLButtonElement>('nav button'));
      botones.find(b => b.textContent?.trim() === tab)!.click();
      f.detectChanges();
      expect(root.querySelector('h2')?.textContent).toBe(tab);
    }
    s.salir();
    f.detectChanges();
    expect(root.textContent).toContain('Iniciar sesión');
  });

  it('persiste la sesión, separa cuentas y permite cambiar la contraseña', async () => {
    s.favorito(1);
    expect(TestBed.runInInjectionContext(() => new PerfilService()).usuario()?.favoritos).toEqual([1]);
    await s.password('prueba123','modificada');
    s.salir();
    await expect(s.acceder('uno@example.com','prueba123')).rejects.toThrow();
    await s.acceder('dos@example.com','prueba456','Juan');
    expect(s.usuario()?.favoritos).toEqual([]);
    s.salir();
    await s.acceder('uno@example.com','modificada');
    expect(s.usuario()?.favoritos).toEqual([1]);
    s.activar(s.usuario()!.id,false);
    expect(s.usuario()).toBeUndefined();
    await expect(s.acceder('uno@example.com','modificada')).rejects.toThrow();
  });

  it('valida, confirma, modifica y cancela una reserva', () => {
    const mesa = {nombre:'Ana',correo:'uno@example.com',personas:2,fecha:'2099-12-10',hora:'14:00'};
    expect(() => s.reservar({...mesa,hora:'18:00'})).toThrow();
    s.reservar(mesa);
    const id = s.usuario()!.reservas[0].id;
    s.gestionar(s.usuario()!.id,id,'confirmar');
    expect(s.usuario()?.avisos).toHaveLength(1);
    s.reservar({...mesa,personas:4},id);
    expect(s.usuario()?.reservas[0].personas).toBe(4);
    s.cancelar(id);
    expect(() => s.reservar(mesa,id)).toThrow();
  });

  it('abona al entregar, repite el pedido y descuenta una sola vez', () => {
    const carrito = TestBed.inject(CarritoService);
    const plato = TestBed.inject(PlatosService).getPlatos()[0];
    carrito.agregarPlato(plato,Math.ceil(105/plato.precio),'Sin cebolla');
    s.pedir(false);
    const c = s.usuario()!;
    const p = c.pedidos[0];
    expect(s.puntos()).toBe(0);
    for (let i=0;i<3;i++) s.gestionar(c.id,p.id,'avanzar');
    expect(s.puntos()).toBe(Math.floor(p.total));
    expect(() => s.gestionar(c.id,p.id,'avanzar')).toThrow();
    s.repetir(p);
    s.pedir(true);
    expect(s.usuario()!.pedidos[0].total).toBeCloseTo(p.total-5);
    expect(s.puntos()).toBe(Math.floor(p.total)-100);
    s.guardar({...c.datos,nacimiento:fechaLocal()});
    s.regalo();
    expect(() => s.regalo()).toThrow();
  });
});