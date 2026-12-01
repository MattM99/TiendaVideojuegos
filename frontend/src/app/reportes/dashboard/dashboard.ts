import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { DashboardResponse } from '../dashboard.model';
import { ReportesService } from '../reportes.service';
import { obtenerMensajeError } from '../../shared/error/error-response';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  readonly dashboard = signal<DashboardResponse | null>(null);
  readonly cargando = signal(false);
  readonly errorMessage = signal('');
  readonly moneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  private readonly reportesService = inject(ReportesService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.cargarDashboard();
  }

  cargarDashboard(): void {
    if (this.cargando()) return;

    this.cargando.set(true);
    this.dashboard.set(null);
    this.errorMessage.set('');

    this.reportesService.obtenerDashboard()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: data => this.dashboard.set(data),
        error: err => {
          this.errorMessage.set(obtenerMensajeError(err, 'No se pudo cargar el dashboard de reportes.'));
        },
      });
  }
}
