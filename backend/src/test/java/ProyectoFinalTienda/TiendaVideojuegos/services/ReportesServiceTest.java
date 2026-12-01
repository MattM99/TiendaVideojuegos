package ProyectoFinalTienda.TiendaVideojuegos.services;

import ProyectoFinalTienda.TiendaVideojuegos.dtos.responses.DashboardResponse;
import ProyectoFinalTienda.TiendaVideojuegos.model.entities.AlquilerEntity;
import ProyectoFinalTienda.TiendaVideojuegos.model.entities.PagoEntity;
import ProyectoFinalTienda.TiendaVideojuegos.model.entities.PenalizacionEntity;
import ProyectoFinalTienda.TiendaVideojuegos.model.enums.EstadoAlquiler;
import ProyectoFinalTienda.TiendaVideojuegos.model.enums.MetodoPago;
import ProyectoFinalTienda.TiendaVideojuegos.repositories.ReportesRepository;
import ProyectoFinalTienda.TiendaVideojuegos.repositories.ReportesRepository.TotalesPagosMes;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.CALLS_REAL_METHODS;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportesServiceTest {

    private static final LocalDate HOY = LocalDate.of(2025, 12, 15);
    private static final LocalDateTime INICIO_MES = LocalDateTime.of(2025, 12, 1, 0, 0);
    private static final LocalDateTime FIN_MES = LocalDateTime.of(2026, 1, 1, 0, 0);

    @Mock
    private ReportesRepository reportesRepository;

    @InjectMocks
    private ReportesService reportesService;

    @Test
    void unMesSinPagosDevuelveCero() {
        when(reportesRepository.obtenerTotalesPagosMes(INICIO_MES, FIN_MES))
                .thenReturn(new ResultadoPagos(null, 0));

        DashboardResponse dashboard = obtenerDashboardEl(HOY);

        assertEquals(0L, dashboard.getCantidadPagosMes());
        assertEquals(BigDecimal.ZERO, dashboard.getPromedioPorAlquiler());
    }

    @Test
    void cuentaPagosGratuitosAunqueElPromedioSeaCero() {
        simularTotalesDePagos(INICIO_MES, FIN_MES,
                crearPago(INICIO_MES, "100.00", "1.00", "0", true),
                crearPago(INICIO_MES.plusDays(1), "200.00", "1.00", "0", false));

        DashboardResponse dashboard = obtenerDashboardEl(HOY);

        assertEquals(2L, dashboard.getCantidadPagosMes());
        assertEquals(new BigDecimal("0.00"), dashboard.getPromedioPorAlquiler());
    }

    @Test
    void incluyePagosGratuitosEnElPromedioConPagosPositivos() {
        simularTotalesDePagos(INICIO_MES, FIN_MES,
                crearPago(INICIO_MES, "100.00", "1.00", "0", true),
                crearPago(INICIO_MES.plusDays(1), "100.00", "0", "0", true));

        DashboardResponse dashboard = obtenerDashboardEl(HOY);

        assertEquals(2L, dashboard.getCantidadPagosMes());
        assertEquals(new BigDecimal("50.00"), dashboard.getPromedioPorAlquiler());
    }

    @Test
    void redondeaElMedioCentavoHaciaArriba() {
        BigDecimal suma = new BigDecimal("100.00").add(new BigDecimal("100.01"));
        when(reportesRepository.obtenerTotalesPagosMes(INICIO_MES, FIN_MES))
                .thenReturn(new ResultadoPagos(suma, 2));

        assertEquals(new BigDecimal("100.01"), obtenerDashboardEl(HOY).getPromedioPorAlquiler());
    }

    @Test
    void usaElMontoRegistradoConDescuentoYPenalizacionIncluidos() {
        PagoEntity pago = crearPago(INICIO_MES, "1000.00", "0.10", "200.00", true);
        simularTotalesDePagos(INICIO_MES, FIN_MES, pago);
        when(reportesRepository.totalPenalizaciones(INICIO_MES, FIN_MES))
                .thenReturn(new BigDecimal("200.00"));

        assertEquals(new BigDecimal("1100.00"), obtenerDashboardEl(HOY).getPromedioPorAlquiler());
    }

    @Test
    void incluyePagosDeAlquileresHistoricosDadosDeBaja() {
        PagoEntity pagoActivo = crearPago(INICIO_MES, "100.00", "0", "0", true);
        PagoEntity pagoDeBaja = crearPago(INICIO_MES, "300.00", "0", "0", false);
        simularTotalesDePagos(INICIO_MES, FIN_MES, pagoActivo, pagoDeBaja);

        assertEquals(new BigDecimal("200.00"), obtenerDashboardEl(HOY).getPromedioPorAlquiler());
    }

    @ParameterizedTest
    @CsvSource({
            "2025-12-31, 2025-12-01T00:00:00, 2026-01-01T00:00:00",
            "2026-01-01, 2026-01-01T00:00:00, 2026-02-01T00:00:00"
    })
    void consultaDesdeElInicioDelMesHastaElComienzoDelMesSiguiente(
            LocalDate hoy, LocalDateTime inicio, LocalDateTime fin
    ) {
        simularTotalesDePagos(inicio, fin,
                crearPago(inicio.minusSeconds(1), "600.00", "0", "0", true),
                crearPago(inicio, "100.00", "0", "0", true),
                crearPago(fin.minusSeconds(1), "200.00", "0", "0", true),
                crearPago(fin, "800.00", "0", "0", true));

        assertEquals(new BigDecimal("150.00"), obtenerDashboardEl(hoy).getPromedioPorAlquiler());
        verify(reportesRepository).obtenerTotalesPagosMes(inicio, fin);
    }

    @Test
    void dividePorCantidadDePagosAunqueHayaMasAlquileres() {
        when(reportesRepository.contarTotalAlquileres()).thenReturn(10L);
        when(reportesRepository.contarAlquileresMes(INICIO_MES.toLocalDate(), FIN_MES.toLocalDate()))
                .thenReturn(6L);
        when(reportesRepository.obtenerTotalesPagosMes(INICIO_MES, FIN_MES))
                .thenReturn(new ResultadoPagos(new BigDecimal("300.00"), 2));

        DashboardResponse dashboard = obtenerDashboardEl(HOY);

        assertEquals(new BigDecimal("150.00"), dashboard.getPromedioPorAlquiler());
        assertEquals(10L, dashboard.getTotalAlquileres());
        assertEquals(6L, dashboard.getAlquileresMesActual());
    }

    private DashboardResponse obtenerDashboardEl(LocalDate hoy) {
        try (var reloj = mockStatic(LocalDate.class, CALLS_REAL_METHODS)) {
            reloj.when(LocalDate::now).thenReturn(hoy);
            return reportesService.obtenerDashboard();
        }
    }

    private void simularTotalesDePagos(LocalDateTime inicio, LocalDateTime fin, PagoEntity... pagos) {
        var pagosDelMes = Arrays.stream(pagos)
                .filter(pago -> !pago.getFechaCreacion().isBefore(inicio) && pago.getFechaCreacion().isBefore(fin))
                .toList();
        BigDecimal suma = pagosDelMes.stream()
                .map(PagoEntity::getMontoFinal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        when(reportesRepository.obtenerTotalesPagosMes(inicio, fin))
                .thenReturn(new ResultadoPagos(suma, pagosDelMes.size()));
    }

    private PagoEntity crearPago(
            LocalDateTime fechaPago, String costoFijo, String descuento, String penalizacion, boolean activo
    ) {
        LocalDate inicioAlquiler = fechaPago.toLocalDate().minusMonths(2);
        AlquilerEntity alquiler = AlquilerEntity.builder()
                .activo(activo)
                .estadoAlquiler(EstadoAlquiler.FINALIZADO)
                .fechaInicio(inicioAlquiler)
                .fechaFin(inicioAlquiler.plusDays(1))
                .montoDiarioAlquiler(new BigDecimal(costoFijo).divide(BigDecimal.valueOf(2)))
                .build();
        BigDecimal montoPenalizacion = new BigDecimal(penalizacion);
        if (montoPenalizacion.signum() > 0) {
            alquiler.agregarPenalizacion(PenalizacionEntity.builder()
                    .motivo("Penalización de prueba")
                    .monto(montoPenalizacion)
                    .build());
        }
        PagoEntity pago = PagoEntity.crear(alquiler, MetodoPago.EFECTIVO, new BigDecimal(descuento));
        pago.setFechaCreacion(fechaPago);
        return pago;
    }

    private record ResultadoPagos(BigDecimal sumaMontos, long cantidadPagos) implements TotalesPagosMes {
        @Override
        public BigDecimal getSumaMontos() {
            return sumaMontos;
        }

        @Override
        public long getCantidadPagos() {
            return cantidadPagos;
        }
    }
}
