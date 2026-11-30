import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { AuthService } from '../../auth/auth-service/auth';
import { VideojuegoService } from '../videojuego.service';
import { VideojuegoListComponent } from './videojuego-list.component';

describe('VideojuegoListComponent al dar de baja un videojuego', () => {
  let componente: VideojuegoListComponent;
  let servicio: jasmine.SpyObj<VideojuegoService>;
  let alerta: jasmine.Spy<typeof window.alert>;

  beforeEach(() => {
    servicio = jasmine.createSpyObj<VideojuegoService>('VideojuegoService', ['delete']);
    alerta = spyOn(window, 'alert');
    spyOn(window, 'confirm').and.returnValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: VideojuegoService, useValue: servicio },
        { provide: AuthService, useValue: { currentUser: signal(null) } },
      ],
    });
    componente = TestBed.runInInjectionContext(() => new VideojuegoListComponent());
  });

  const mensaje = 'No se puede dar de baja el videojuego porque tiene inventarios activos.';
  const mensajeGenerico = 'Error al eliminar el videojuego';
  const casos = [
    { formato: 'ErrorResponse con mensaje', cuerpo: { status: 400, error: 'Bad Request', mensaje }, esperado: mensaje },
    { formato: 'texto plano', cuerpo: mensaje, esperado: mensaje },
    { formato: 'ErrorResponse sin mensaje válido', cuerpo: { mensaje: '   ' }, esperado: mensajeGenerico },
  ];

  for (const { formato, cuerpo, esperado } of casos) {
    it(`muestra el mensaje esperado si el 400 llega como ${formato}`, () => {
      servicio.delete.and.returnValue(
        throwError(() => new HttpErrorResponse({ error: cuerpo, status: 400 })),
      );

      componente.delete(4);

      expect(servicio.delete).toHaveBeenCalledOnceWith(4);
      expect(alerta).toHaveBeenCalledOnceWith(esperado);
    });
  }
});
