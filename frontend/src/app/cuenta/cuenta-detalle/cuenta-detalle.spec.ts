import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../../auth/auth-service/auth';
import { CuentaService } from '../cuenta.service';
import { CuentaDetalle } from './cuenta-detalle';

describe('CuentaDetalle', () => {
  let componente: CuentaDetalle;
  let servicio: jasmine.SpyObj<CuentaService>;
  let alerta: jasmine.Spy<typeof window.alert>;
  const mensaje = 'No tenés permisos para realizar esta operación.';

  beforeEach(() => {
    servicio = jasmine.createSpyObj<CuentaService>('CuentaService', ['cambiarRol', 'darDeBaja']);
    alerta = spyOn(window, 'alert');
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(console, 'error');

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: CuentaService, useValue: servicio },
        { provide: AuthService, useValue: { currentUser: signal(null) } },
      ],
    });
    componente = TestBed.runInInjectionContext(() => new CuentaDetalle());
    componente.cuenta.set({
      nickname: 'admin-prueba',
      rol: 'ADMINISTRADOR',
      estado: 'ACTIVO',
      persona: { dni: '12345678', nombre: 'Persona', apellido: 'Prueba' },
    });
  });

  const casos = [
    { formato: 'ErrorResponse', cuerpo: { status: 403, error: 'Forbidden', mensaje } },
    { formato: 'texto plano', cuerpo: mensaje },
  ];

  for (const { formato, cuerpo } of casos) {
    it(`muestra el mensaje del 403 en ${formato} al cambiar el rol`, () => {
      servicio.cambiarRol.and.returnValue(
        throwError(() => new HttpErrorResponse({ error: cuerpo, status: 403 })),
      );

      componente.cambiarRol('EMPLEADO');

      expect(servicio.cambiarRol).toHaveBeenCalledOnceWith('admin-prueba', 'EMPLEADO');
      expect(alerta).toHaveBeenCalledOnceWith(mensaje);
    });

    it(`muestra el mensaje del 403 en ${formato} al dar de baja la cuenta`, () => {
      servicio.darDeBaja.and.returnValue(
        throwError(() => new HttpErrorResponse({ error: cuerpo, status: 403 })),
      );

      componente.darDeBaja();

      expect(servicio.darDeBaja).toHaveBeenCalledOnceWith('admin-prueba');
      expect(alerta).toHaveBeenCalledOnceWith(mensaje);
    });
  }
});
