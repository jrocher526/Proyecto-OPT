
// IMPORTACIONES DE ANGULAR


import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';


// COMPONENTES DE IONIC

import {
  IonContent,
  IonGrid,
  IonRow,
  IonCol,
  IonButton,
  IonIcon,
  IonSkeletonText,
} from '@ionic/angular';

// COMPONENTES PERSONALIZADOS

import { CabeceraComponent } from '../components/cabecera/cabecera.component';

import { PlatoCardComponent } from '../components/plato-card/plato-card.component';

// INTERFAZ Y SERVICIO DE PLATOS

import { Plato } from '../models/plato';

import { PlatosService } from '../services/platos';

// ICONOS DE IONICONS

import { addIcons } from 'ionicons';

import {
  restaurantOutline,
  calendarOutline,
  arrowForwardOutline,
  leafOutline,
} from 'ionicons/icons';

// CONFIGURACIÓN DE HOME

@Component({
  selector: 'app-home',

  standalone: true,

  templateUrl: 'home.page.html',

  styleUrls: ['home.page.scss'],

  // Componentes necesarios para el HTML
  imports: [
    CommonModule,
    RouterLink,

    // Componentes propios
    CabeceraComponent,
    PlatoCardComponent,

    // Componentes de Ionic
    IonContent,
    IonGrid,
    IonRow,
    IonCol,
    IonButton,
    IonIcon,
    IonSkeletonText,
  ],
})
export class HomePage {
  // Lista de platos destacados que mostraremos en Inicio
  get platosDestacados(): Plato[] {
    return this.platosService.getPlatos().filter(p => p.destacado).slice(0, 3);
  }

  // Controla si mostramos el skeleton o el contenido real
  cargando: boolean = true;

  // CONSTRUCTOR

  constructor(private platosService: PlatosService, private cdr: ChangeDetectorRef) {
    // Registramos los iconos de la página
    addIcons({
      restaurantOutline,
      calendarOutline,
      arrowForwardOutline,
      leafOutline,

    });

    // Simulamos una carga de 2 segundos
    setTimeout(() => {
      // Finalizamos la carga
      this.cargando = false;

      console.log('Skeleton terminado');
      this.cdr.detectChanges();
    }, 2000);

  }
}
