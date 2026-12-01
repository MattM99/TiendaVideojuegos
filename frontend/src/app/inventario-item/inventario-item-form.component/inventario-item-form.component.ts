import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InventarioItemService } from '../inventario-item.service';
import { VideojuegoService } from '../../videojuego/videojuego.service';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../auth/auth-service/auth';
import { obtenerMensajeError } from '../../shared/error/error-response';
import { InventarioItemModel } from '../inventario-item.model';

@Component({
  selector: 'app-inventario-item-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './inventario-item-form.component.html',
  styleUrls: ['./inventario-item-form.component.css'],
})
export class InventarioItemFormComponent {
  inventarioService = inject(InventarioItemService);
  videojuegosService = inject(VideojuegoService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  route = inject(ActivatedRoute);
  router = inject(Router);

  isEdit = false;
  id: string = '';

  videojuegos = signal<{ id: number; titulo: string }[]>([]);

  precioError = signal('');
  stockTotalError = signal('');
  stockDisponibleError = signal('');

  readonly inventarioActual = signal<InventarioItemModel | null>(null);
  readonly errorCarga = signal('');
  readonly errorGuardarPrecio = signal('');
  readonly guardandoPrecio = signal(false);
  readonly unidadesAAgregar = signal<number | null>(null);
  readonly errorStock = signal('');
  readonly stockAgregado = signal(false);
  readonly stockDesactualizado = signal(false);
  readonly agregandoStock = signal(false);
  readonly actualizandoStock = signal(false);
  readonly procesandoStock = computed(() => this.agregandoStock() || this.actualizandoStock());

  readonly puedeModificar = computed(() => {
    const inventario = this.inventarioActual();
    return inventario !== null &&
      inventario.activo !== false &&
      inventario.videojuego.activo !== false &&
      this.auth.hasRole(['FOUNDER', 'ADMINISTRADOR']);
  });

  readonly maximoUnidades = computed(() =>
    2_147_483_647 - (this.inventarioActual()?.stockTotal ?? 0)
  );
  readonly cantidadValida = computed(() => {
    const cantidad = this.unidadesAAgregar();
    return cantidad !== null && Number.isInteger(cantidad) && cantidad > 0 && cantidad <= this.maximoUnidades();
  });

  plataformas = [
    'SEGA',
    'FAMILY',
    'PS1',
    'PS2',
    'PS3',
    'PS4',
    'PS5',
    'XBOX',
    'SWITCH'
  ];

  item = signal({
    videojuegoId: 0,
    plataforma: '',
    precioDiario: 0,
    stockTotal: 0,
    stockDisponible: 0,
  });

  canSave = computed(() => {
    const v = this.item();

    return (
      v.videojuegoId > 0 &&
      v.plataforma.trim() !== '' &&
      v.precioDiario > 0 &&
      this.precioError() === '' &&
      v.stockTotal >= 0 &&
      v.stockDisponible >= 0 &&
      v.stockDisponible <= v.stockTotal &&
      this.stockTotalError() === '' &&
      this.stockDisponibleError() === ''
    );
  });

  ngOnInit() {
    const routeId = this.route.snapshot.paramMap.get('id');

    if (routeId) {
      this.id = routeId;
      this.isEdit = true;

      this.inventarioService.getById(routeId).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (data) => {
          this.inventarioActual.set(data);
          this.item.update(v => ({ ...v, precioDiario: data.precioDiario }));
        },
        error: err => this.errorCarga.set(obtenerMensajeError(err, 'No se pudo cargar el ítem a editar.')),
      });
      return;
    }

    this.videojuegosService.getAll().subscribe({
      next: (lista) =>
        this.videojuegos.set(
          lista.map((v) => ({
            id: v.videojuegoId!,
            titulo: v.titulo,
          }))
        ),
      error: () => alert('No se pudo cargar la lista de videojuegos'),
    });
  }

  updateVideojuego(id: number | string) {
    this.item.update((v) => ({ ...v, videojuegoId: Number(id) }));
  }

  updatePlataforma(value: string) {
    this.item.update((v) => ({ ...v, plataforma: value }));
  }

  updatePrecio(value: number | string) {
    this.errorGuardarPrecio.set('');
    const numero = Number(value);
    if (isNaN(numero) || numero <= 0) {
      this.precioError.set('El precio debe ser un número positivo');
      return;
    }
    if (numero > 99999) {
      this.precioError.set('El precio no puede ser mayor a 99999');
      return;
    }
    this.precioError.set('');

    this.item.update((v) => ({ ...v, precioDiario: numero }));
  }

  updateStockTotal(value: number | string) {
    const numero = Number(value);

    if (isNaN(numero) || numero < 0) {
      this.stockTotalError.set('El stock debe ser positivo');
      return;
    }

    if (numero > 999) {
      this.stockTotalError.set('El stock no puede exceder 999');
      return;
    }

    this.stockTotalError.set('');
    this.item.update((v) => ({ ...v, stockTotal: numero }));
  }

  updateStockDisponible(value: number | string) {
    const numero = Number(value);

    if (isNaN(numero) || numero < 0) {
      this.stockDisponibleError.set('El stock debe ser positivo');
      return;
    }

    if (numero > 999) {
      this.stockDisponibleError.set('El stock no puede exceder 999');
      return;
    }

    this.stockDisponibleError.set('');
    this.item.update((v) => ({ ...v, stockDisponible: numero }));
  }

  guardar() {
    if (this.isEdit) return;

    if (!this.canSave()) {
      alert('Revise los datos del inventario');
      return;
    }

    this.inventarioService.create(this.item() as any).subscribe({
      next: () => this.router.navigate(['/inventario']),
      error: (err) => {
        console.error(err);
        alert('Error al crear el item');
      },
    });
  }

  guardarPrecio() {
    const precio = this.item().precioDiario;
    if (!this.puedeModificar() || this.guardandoPrecio() || this.procesandoStock() ||
        precio <= 0 || this.precioError()) return;

    this.errorGuardarPrecio.set('');
    this.guardandoPrecio.set(true);
    this.inventarioService.update(this.id, precio).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        alert('Precio guardado correctamente.');
        void this.router.navigate(['/inventario']);
      },
      error: err => {
        this.guardandoPrecio.set(false);
        this.errorGuardarPrecio.set(obtenerMensajeError(err, 'No se pudo guardar el precio.'));
      },
    });
  }

  cambiarUnidades(cantidad: number | null) {
    this.unidadesAAgregar.set(cantidad);
    this.errorStock.set('');
    this.stockAgregado.set(false);
  }

  agregarStock() {
    const cantidad = this.unidadesAAgregar();
    if (!this.puedeModificar() || this.guardandoPrecio() || this.procesandoStock() ||
        this.stockDesactualizado() || cantidad === null || !this.cantidadValida()) return;

    this.errorStock.set('');
    this.stockAgregado.set(false);
    this.agregandoStock.set(true);
    this.inventarioService.agregarStock(this.id, cantidad).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.agregandoStock.set(false))
    ).subscribe({
      next: () => {
        this.unidadesAAgregar.set(null);
        this.stockAgregado.set(true);
        this.stockDesactualizado.set(true);
        this.recargarStock();
      },
      error: err => this.errorStock.set(obtenerMensajeError(err, 'No se pudo agregar stock.')),
    });
  }

  recargarStock() {
    if (!this.stockDesactualizado() || this.actualizandoStock() || this.guardandoPrecio()) return;

    this.errorStock.set('');
    this.actualizandoStock.set(true);
    this.inventarioService.getById(this.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.actualizandoStock.set(false))
    ).subscribe({
      next: inventario => {
        this.inventarioActual.set(inventario);
        this.stockDesactualizado.set(false);
      },
      error: err => this.errorStock.set(
        obtenerMensajeError(err, 'El stock se agregó, pero no se pudo consultar el saldo actualizado.')
      ),
    });
  }

  cancelar() {
    this.router.navigate(['/inventario']);
  }
}
