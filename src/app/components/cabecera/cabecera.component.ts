import { AdministradorComponent } from '../administrador/administrador.component';
import { Component } from '@angular/core';

// Navegación de Angular
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

// Componentes y herramientas de Ionic
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonPopover,
  IonModal,
  IonList,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption
} from '@ionic/angular';

// Registro de iconos
import { addIcons } from 'ionicons';


import {
  shieldCheckmarkOutline,
  restaurantOutline,
  homeOutline,
  fastFoodOutline,
  calendarOutline,
  settingsOutline,
  moonOutline,
  sunnyOutline,
  languageOutline,
  personCircleOutline,
  menuOutline,
  leafOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-cabecera',

  standalone: true,

  templateUrl: './cabecera.component.html',

  styleUrls: ['./cabecera.component.scss'],

  imports: [
    RouterLink,
    RouterLinkActive,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonPopover,
    IonModal,
    AdministradorComponent,
    IonList,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption
  ]
})

export class CabeceraComponent {

  // Ionic conserva las páginas: cada cabecera necesita sus propios triggers.
  private static siguienteId = 0;
  private readonly idCabecera = CabeceraComponent.siguienteId++;
  readonly idMenu = 'abrir-menu-' + this.idCabecera;
  readonly idAjustes = 'abrir-ajustes-' + this.idCabecera;

  // Guardamos la preferencia del modo oscuro
  modoOscuro: boolean = false;

  // Idioma seleccionado
  idioma: string = 'es';

  constructor(private router: Router) {

    // Registramos todos los iconos
    addIcons({
      shieldCheckmarkOutline,
      restaurantOutline,
      homeOutline,
      fastFoodOutline,
      calendarOutline,
      settingsOutline,
      moonOutline,
      sunnyOutline,
      languageOutline,
      personCircleOutline,
      menuOutline,
      leafOutline
    });

    // Recuperamos la apariencia guardada
    this.modoOscuro =
      localStorage.getItem('modoOscuro') === 'true';

    // Aplicamos la apariencia
    document.documentElement.classList.toggle(
      'ion-palette-dark',
      this.modoOscuro
    );

    // Recuperamos el idioma guardado
    this.idioma = localStorage.getItem('idioma') || 'es';

    document.documentElement.lang = this.idioma;
  }

  // RouterLink lleva a Inicio; si ya estamos allí, hacemos una recarga real.
  recargarInicio(evento: MouseEvent): void {
    // Conservamos abrir en otra pestaña con Ctrl/Cmd, Mayús o clic central.
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) {
      return;
    }

    if (this.router.isActive('/home', {
      paths: 'exact',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored'
    })) {
      evento.preventDefault();
      window.location.reload();
    }
  }
  // Cambiar entre modo claro y oscuro
  cambiarTema() {

    this.modoOscuro = !this.modoOscuro;

    document.documentElement.classList.toggle(
      'ion-palette-dark',
      this.modoOscuro
    );

    // Guardamos la preferencia
    localStorage.setItem(
      'modoOscuro',
      String(this.modoOscuro)
    );
  }

  // Cambiar la preferencia de idioma
  cambiarIdioma(evento: CustomEvent) {

    this.idioma = evento.detail.value;

    localStorage.setItem('idioma', this.idioma);

    document.documentElement.lang = this.idioma;
  }

  async abrirAdministrador(ajustes: IonPopover, panel: IonModal): Promise<void> {
    await ajustes.dismiss();
    await panel.present();
  }

  async abrirPerfil(ajustes: IonPopover) {
    await ajustes.dismiss();
    await this.router.navigateByUrl('/perfil');
  }
}
