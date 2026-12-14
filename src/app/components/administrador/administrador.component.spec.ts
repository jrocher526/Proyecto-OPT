import { TestBed } from '@angular/core/testing';
import { AdministradorComponent, CLAVE_PANEL } from './administrador.component';
import { CarritoService } from '../../services/carrito';
import { PlatosService } from '../../services/platos';



describe('Administración de la carta', () => {
  beforeEach(() => { TestBed.configureTestingModule({ providers: [{ provide: CLAVE_PANEL, useValue: 'ejemplo-test' }] }); });
  beforeEach(() => localStorage.removeItem('origen.carta.v1'));
  afterEach(() => localStorage.removeItem('origen.carta.v1'));

  it('solo muestra la gestión con la contraseña correcta y vuelve a bloquear al abrir', async () => {
    const f = TestBed.createComponent(AdministradorComponent);
    f.detectChanges();
    await f.whenStable();
    const raiz: HTMLElement = f.nativeElement;
    const campo = raiz.querySelector('input[type=password]') as HTMLInputElement;
    for (const intento of ['otra', 'ejemplo-test']) {
      campo.value = intento;
      campo.dispatchEvent(new Event('input'));
      raiz.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      f.detectChanges();
      await f.whenStable();
      expect(raiz.querySelectorAll('article').length).toBe(intento === 'ejemplo-test' ? 30 : 0);
      if (intento !== 'ejemplo-test') expect(raiz.querySelector('[role=alert]')).toBeTruthy();
    }
    f.destroy();
    const nueva = TestBed.createComponent(AdministradorComponent);
    nueva.detectChanges();
    expect(nueva.nativeElement.querySelector('input[type=password]')).toBeTruthy();
  });

  it('guarda altas, respeta cancelar, actualiza el carrito y persiste el borrado', () => {
    const f = TestBed.createComponent(AdministradorComponent);
    const panel = f.componentInstance;
    const carrito = TestBed.inject(CarritoService);
    panel.clave = 'ejemplo-test';
    panel.entrar();
    panel.editar();
    Object.assign(panel.borrador!, { nombre: 'Prueba', descripcion: 'Con queso', precio: 5, destacado: true });
    panel.guardar();
    const plato = panel.carta.getPlatos()[0];
    expect(new PlatosService(carrito).getPlatoPorId(plato.id)?.nombre).toBe('Prueba');
    carrito.agregarPlato(plato, 2, 'Sin sal');
    panel.editar(plato);
    panel.borrador!.precio = 9;
    panel.cancelar();
    expect(carrito.getTotal()).toBe(10);
    panel.editar(plato);
    panel.borrador!.precio = 6.5;
    panel.guardar();
    expect(carrito.getTotal()).toBe(13);
    expect(new PlatosService(carrito).getPlatoPorId(plato.id)?.precio).toBe(6.5);
    panel.pendiente = plato;
    panel.eliminar();
    expect(carrito.getProductos()).toHaveLength(0);
    expect(new PlatosService(carrito).getPlatoPorId(plato.id)).toBeUndefined();
  });

  it('rechaza datos inválidos sin alterar la carta', () => {
    const servicio = TestBed.inject(PlatosService);
    const plato = servicio.getPlatos()[0];
    expect(() => servicio.guardar({ ...plato, precio: -1 })).toThrow();
    expect(() => servicio.guardar({ ...plato, nombre: '   ' })).toThrow();
    expect(servicio.getPlatos()[0]).toEqual(plato);
  });
});
