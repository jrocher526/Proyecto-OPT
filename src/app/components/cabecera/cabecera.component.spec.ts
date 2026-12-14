import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CabeceraComponent } from './cabecera.component';

describe('CabeceraComponent', () => {
  let component: CabeceraComponent;
  let fixture: ComponentFixture<CabeceraComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(CabeceraComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('vincula los menus a su propia cabecera cuando Ionic conserva varias paginas', () => {
    const otras = [
      TestBed.createComponent(CabeceraComponent),
      TestBed.createComponent(CabeceraComponent),
    ];
    try {
      // TestBed retira los contenedores anteriores al crear otra fixture.
      // Reinsertamos las tres para reproducir las páginas retenidas por Ionic.
      [fixture, ...otras].forEach(f => document.body.appendChild(f.nativeElement));
      otras.forEach(f => f.detectChanges());
      const ids = new Set<string>();
      for (const f of [fixture, ...otras]) {
        const cabecera: HTMLElement = f.nativeElement;
        const menus = cabecera.querySelectorAll('ion-popover');
        expect(menus.length).toBe(2);
        for (const menu of Array.from(menus)) {
          const trigger = (menu as HTMLElement & { trigger: string }).trigger;
          expect(trigger).toBeTruthy();
          expect(ids.has(trigger)).toBe(false);
          ids.add(trigger);
          const boton = cabecera.querySelector('ion-button[id="' + trigger + '"]');
          expect(boton).not.toBeNull();
          expect(document.getElementById(trigger)).toBe(boton);
        }
      }
      expect(ids.size).toBe(6);
    } finally {
      otras.forEach(f => f.destroy());
    }
  });
});
