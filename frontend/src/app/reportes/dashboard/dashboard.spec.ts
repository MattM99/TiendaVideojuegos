import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardResponse } from '../dashboard.model';
import { Dashboard } from './dashboard';

const ENDPOINT = 'http://localhost:8080/api/reportes/dashboard';
const SIN_DATOS: DashboardResponse = {
  totalAlquileres: 0,
  alquileresActivos: 0,
  alquileresFinalizanManiana: 0,
  alquileresMesActual: 0,
  cantidadPagosMes: 0,
  ingresosMes: 0,
  ingresosPenalizacionesMes: 0,
  promedioPorAlquiler: 0,
  videojuegosAlquilados: 0,
  juegosMasAlquilados: [],
  generosMasAlquilados: [],
  plataformasMasAlquiladas: [],
  clientesFrecuentes: [],
};

describe('Dashboard', () => {
  let fixture: ComponentFixture<Dashboard>;
  let http: HttpTestingController;
  let vista: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Dashboard);
    vista = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function texto(selector: string): string {
    return (vista.querySelector(selector)?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  it('muestra la carga y luego los importes y cantidades de la respuesta', () => {
    expect(texto('.loading')).toBe('Cargando dashboard...');
    expect(vista.querySelector('.stats-grid')).toBeNull();

    http.expectOne({ url: ENDPOINT, method: 'GET' }).flush({
      ...SIN_DATOS,
      cantidadPagosMes: 15,
      ingresosMes: 187772.70,
      ingresosPenalizacionesMes: 200,
      promedioPorAlquiler: 12518.18,
      videojuegosAlquilados: 6,
      juegosMasAlquilados: [{ titulo: 'Terraria', cantidad: 3 }],
    });
    fixture.detectChanges();

    expect(vista.querySelector('.loading')).toBeNull();
    expect(texto('.stats-grid')).toContain('$ 187.772,70');
    expect(texto('.stats-grid')).toContain('$ 200,00');
    expect(texto('.stats-grid')).toContain('$ 12.518,18');
    expect(texto('.stat-card:last-child .stat-heading')).toBe('Unidades Alquiladas');
    expect(texto('.stat-card:last-child h2')).toBe('6');
    expect(texto('.ranking-card tbody')).toContain('Terraria');
    expect(vista.querySelectorAll('.empty-ranking').length).toBe(3);
  });

  it('muestra el mes sin pagos y los cuatro rankings vacíos', () => {
    http.expectOne(ENDPOINT).flush(SIN_DATOS);
    fixture.detectChanges();

    expect(texto('.empty-average')).toBe('Sin pagos en el período');
    expect(vista.querySelector('.empty-average')?.parentElement?.querySelector('h2')).toBeNull();
    expect(texto('.money h2')).toBe('$ 0,00');
    expect(vista.querySelectorAll('.empty-ranking').length).toBe(4);
    for (const celda of vista.querySelectorAll('.empty-ranking')) {
      expect(celda.textContent?.trim()).toBe('Sin datos disponibles');
    }
  });

  it('muestra un promedio de $ 0,00 si hubo pagos gratuitos', () => {
    http.expectOne(ENDPOINT).flush({ ...SIN_DATOS, cantidadPagosMes: 2 });
    fixture.detectChanges();

    expect(vista.querySelector('.empty-average')).toBeNull();
    expect(texto('.money:nth-child(7) h2')).toBe('$ 0,00');
  });

  it('muestra el promedio recibido cuando hay pagos gratuitos y positivos', () => {
    http.expectOne(ENDPOINT).flush({
      ...SIN_DATOS,
      cantidadPagosMes: 2,
      ingresosMes: 100,
      promedioPorAlquiler: 50,
    });
    fixture.detectChanges();

    expect(vista.querySelector('.empty-average')).toBeNull();
    expect(texto('.money:nth-child(7) h2')).toBe('$ 50,00');
  });

  it('omite los datos previos tras un error y permite reintentar', () => {
    http.expectOne(ENDPOINT).flush({ ...SIN_DATOS, totalAlquileres: 12 });
    fixture.detectChanges();
    expect(texto('.stat-card h2')).toBe('12');

    fixture.componentInstance.cargarDashboard();
    fixture.detectChanges();
    expect(vista.querySelector('.stats-grid')).toBeNull();

    http.expectOne(ENDPOINT).flush({ mensaje: 'Reportes no disponibles.' }, {
      status: 503,
      statusText: 'Service Unavailable',
    });
    fixture.detectChanges();

    expect(texto('[role="alert"]')).toBe('Reportes no disponibles.');
    expect(vista.querySelector('.stats-grid')).toBeNull();
    const reintentar = vista.querySelector<HTMLButtonElement>('.retry-button');
    expect(reintentar?.textContent?.trim()).toBe('Reintentar');
    reintentar?.click();
    fixture.detectChanges();
    expect(texto('.loading')).toBe('Cargando dashboard...');
    expect(vista.querySelector('[role="alert"]')).toBeNull();

    http.expectOne({ url: ENDPOINT, method: 'GET' }).flush({ ...SIN_DATOS, totalAlquileres: 15 });
    fixture.detectChanges();

    expect(texto('.stat-card h2')).toBe('15');
    expect(vista.querySelector('.retry-button')).toBeNull();
  });
});
