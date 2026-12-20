import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { MetodoPago } from '../../models/metodo-pago.model';
import { Alquiler } from '../alquiler';
import { AlquilerModel } from '../alquiler.model';
import { CerrarAlquiler } from './cerrar-alquiler';

describe('CerrarAlquiler', () => {
  const alquiler: AlquilerModel = {
    alquilerId: 1,
    personaResponse: { dni: 12345678, nombre: 'Ana', apellido: 'Pérez' },
    fechaInicio: '2026-11-20',
    fechaFin: '2026-11-21',
    estadoAlquiler: 'EN_CURSO',
    carrito: [],
    penalizaciones: [],
    montoDiarioAlquiler: 5000,
  };

  let fixture: ComponentFixture<CerrarAlquiler>;
  let servicio: jasmine.SpyObj<Alquiler>;
  let router: jasmine.SpyObj<Router>;
  let respuesta: Subject<AlquilerModel>;

  beforeEach(async () => {
    respuesta = new Subject<AlquilerModel>();
    servicio = jasmine.createSpyObj('Alquiler', ['obtenerAlquiler', 'cerrarAlquiler']);
    servicio.obtenerAlquiler.and.returnValue(of(alquiler));
    servicio.cerrarAlquiler.and.returnValue(respuesta.asObservable());
    router = jasmine.createSpyObj('Router', ['navigate']);
    router.navigate.and.resolveTo(true);
    spyOn(window, 'alert');
    spyOn(console, 'error');

    await TestBed.configureTestingModule({
      imports: [CerrarAlquiler],
      providers: [
        provideZonelessChangeDetection(),
        { provide: Alquiler, useValue: servicio },
        { provide: ActivatedRoute, useValue: { snapshot: { params: { id: '1' } } } },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CerrarAlquiler);
    fixture.detectChanges();
  });

  const opcionesEsperadas = [
    ['Efectivo', 'EFECTIVO'],
    ['Tarjeta de débito', 'DEBITO'],
    ['Tarjeta de crédito', 'CREDITO'],
    ['Transferencia', 'TRANSFERENCIA'],
  ] as const;

  it('muestra en orden los cuatro métodos de pago', () => {
    const vista: HTMLElement = fixture.nativeElement;
    const selector = vista.querySelector<HTMLSelectElement>('select[formControlName="metodoPago"]')!;

    const etiquetas = Array.from(selector.options).slice(1).map(opcion => opcion.text.trim());

    expect(etiquetas).toEqual(opcionesEsperadas.map(([etiqueta]) => etiqueta));
  });

  for (const [etiqueta, codigo] of opcionesEsperadas) {
    it(`envía ${codigo} al cerrar con ${etiqueta}`, () => {
      const vista: HTMLElement = fixture.nativeElement;
      const selector = vista.querySelector<HTMLSelectElement>('select[formControlName="metodoPago"]')!;
      const opcion = Array.from(selector.options).find(opcion => opcion.text.trim() === etiqueta)!;
      selector.value = opcion.value;
      selector.dispatchEvent(new Event('change'));
      fixture.detectChanges();

      vista.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();

      expect(servicio.cerrarAlquiler).toHaveBeenCalledTimes(1);
      const [alquilerId, request] = servicio.cerrarAlquiler.calls.mostRecent().args;
      expect(alquilerId).toBe(1);
      expect<string>(request.metodoPago).toBe(codigo);
    });
  }

  it('envía el 100 % una sola vez y navega solo tras la confirmación', () => {
    const componente = fixture.componentInstance;
    componente.form.patchValue({ metodoPago: MetodoPago.TRANSFERENCIA, descuento: 100 });

    expect(componente.form.valid).toBeTrue();
    componente.cerrarAlquiler();
    componente.cerrarAlquiler();
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(boton.disabled).toBeTrue();
    expect(servicio.cerrarAlquiler).toHaveBeenCalledOnceWith(1, {
      metodoPago: MetodoPago.TRANSFERENCIA,
      descuento: 1,
      penalizaciones: [],
    });
    expect(router.navigate).not.toHaveBeenCalled();

    respuesta.next({ ...alquiler, estadoAlquiler: 'FINALIZADO' });
    respuesta.complete();

    expect(router.navigate).toHaveBeenCalledOnceWith(['/alquileres']);
  });

  it('muestra el mensaje del backend y conserva todos los campos después de un error', () => {
    const componente = fixture.componentInstance;
    componente.agregarPenalizacion();
    const datos = {
      metodoPago: MetodoPago.EFECTIVO,
      descuento: 50,
      penalizaciones: [{ motivo: 'Daño', monto: 200 }],
    };
    componente.form.setValue(datos);
    componente.cerrarAlquiler();

    respuesta.error(new HttpErrorResponse({
      status: 400,
      error: { mensaje: 'El importe final del alquiler no puede ser negativo.' },
    }));
    fixture.detectChanges();

    const alerta = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alerta.textContent?.trim()).toBe('El importe final del alquiler no puede ser negativo.');
    expect(componente.form.getRawValue()).toEqual(datos);
    expect(componente.cerrando()).toBeFalse();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
