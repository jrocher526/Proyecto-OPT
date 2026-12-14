import { Router } from '@angular/router';
import { PerfilService } from '../../services/perfil';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CabeceraComponent } from '../../components/cabecera/cabecera.component';

// Permite utilizar ngModel
import { FormsModule } from '@angular/forms';

// Componentes de Ionic
import {
  IonContent,
  IonButton,
  IonGrid,
  IonRow,
  IonCol,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonInput,
  IonSelect,
  IonSelectOption
} from '@ionic/angular';


@Component({
  selector: 'app-reservas',

  templateUrl: './reservas.page.html',

  styleUrls: ['./reservas.page.scss'],

  imports: [
    FormsModule,
    CommonModule,
    IonContent,
    IonButton,
    IonGrid,
    IonRow,
    IonCol,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonInput,
    IonSelect,
    CabeceraComponent,
    IonSelectOption
  ]
})

export class ReservasPage {

  // DATOS DEL FORMULARIO

  nombre: string = '';

  correo: string = '';

  fecha: string = '';

  hora: string = '';

// Número de personas o la opción "Más personas"
personas: number | 'mas' | null = null;

// Cantidad personalizada introducida por el cliente
personasExtra: number | null = null;

  readonly perfil = inject(PerfilService);
  private router = inject(Router);
  aviso = '';
  private anterior?: string;

  ionViewWillEnter() {
    const c = this.perfil.usuario();
    if (this.anterior && this.anterior !== c?.id) {
      this.fecha = this.hora = '';
      this.personas = this.personasExtra = null;
    }
    this.anterior = c?.id;
    this.nombre = c?.datos.nombre ?? '';
    this.correo = c?.datos.correo ?? '';
    this.aviso = '';
  }

  reservar() {
    if (!this.perfil.usuario()) {
      this.router.navigateByUrl('/perfil?volver=reservas');
      return;
    }
    const personas = Number(this.personas === 'mas' ? this.personasExtra : this.personas);
    try {
      if (this.personas === 'mas' && personas < 7) throw Error('Indica 7 personas o más.');
      this.perfil.reservar({nombre:this.nombre, correo:this.correo, fecha:this.fecha, hora:this.hora, personas});
      this.aviso = 'Reserva pendiente de confirmación. Puedes modificarla en Mi perfil.';
      this.fecha = this.hora = '';
      this.personas = this.personasExtra = null;
    } catch (e) { this.aviso = (e as Error).message; }
  }

}