package ProyectoFinalTienda.TiendaVideojuegos.services;

import ProyectoFinalTienda.TiendaVideojuegos.model.enums.EstadoAlquiler;
import ProyectoFinalTienda.TiendaVideojuegos.repositories.ReportesRepository;
import ProyectoFinalTienda.TiendaVideojuegos.repositories.ReportesRepository.TotalesPagosMes;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.CALLS_REAL_METHODS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportesIndicadoresOperativosTest {

    @Mock
    private ReportesRepository reportesRepository;

    @InjectMocks
    private ReportesService reportesService;

    @Test
    void elConteoDeActivosExigeAmbasCondiciones() throws NoSuchMethodException {
        assertEquals(normalizar("""
                SELECT COUNT(a)
                FROM AlquilerEntity a
                WHERE a.estadoAlquiler = 'EN_CURSO'
                  AND a.activo = true
                """), consulta("contarActivos"));
    }

    @Test
    void elConteoDeVencimientosExigeActivoEstadoYFechaExacta() throws NoSuchMethodException {
        assertEquals(normalizar("""
                SELECT COUNT(a)
                FROM AlquilerEntity a
                WHERE a.fechaFin = :fecha
                  AND a.estadoAlquiler = :estado
                  AND a.activo = true
                """), consulta("contarFinalizanPronto", LocalDate.class, EstadoAlquiler.class));
    }

    @Test
    void lasUnidadesEnCursoSeSumanYLaConsultaVaciaDevuelveCero() throws NoSuchMethodException {
        assertEquals(normalizar("""
                SELECT COALESCE(SUM(d.cantidad), 0)
                FROM DetalleAlquilerEntity d
                JOIN d.alquiler a
                WHERE a.estadoAlquiler = 'EN_CURSO'
                  AND a.activo = true
                """), consulta("contarVideojuegosAlquilados"));
    }

    @Test
    void elDashboardPideMananaEnCursoYUsaElTotalDeUnidadesDelRepositorio() {
        LocalDate hoy = LocalDate.of(2025, 12, 31);
        LocalDate manana = LocalDate.of(2026, 1, 1);
        when(reportesRepository.contarActivos()).thenReturn(3L);
        when(reportesRepository.contarFinalizanPronto(manana, EstadoAlquiler.EN_CURSO)).thenReturn(1L);
        when(reportesRepository.contarVideojuegosAlquilados()).thenReturn(6L);
        when(reportesRepository.obtenerTotalesPagosMes(any(), any())).thenReturn(mock(TotalesPagosMes.class));

        try (var reloj = mockStatic(LocalDate.class, CALLS_REAL_METHODS)) {
            reloj.when(LocalDate::now).thenReturn(hoy);
            var dashboard = reportesService.obtenerDashboard();

            assertEquals(3L, dashboard.getAlquileresActivos());
            assertEquals(1L, dashboard.getAlquileresFinalizanManiana());
            assertEquals(6L, dashboard.getVideojuegosAlquilados());
        }
    }

    @Test
    void elDashboardConservaCeroCuandoNoHayAlquileresOperativos() {
        LocalDate hoy = LocalDate.of(2026, 1, 1);
        LocalDate manana = LocalDate.of(2026, 1, 2);
        when(reportesRepository.contarActivos()).thenReturn(0L);
        when(reportesRepository.contarFinalizanPronto(manana, EstadoAlquiler.EN_CURSO)).thenReturn(0L);
        when(reportesRepository.contarVideojuegosAlquilados()).thenReturn(0L);
        when(reportesRepository.obtenerTotalesPagosMes(any(), any())).thenReturn(mock(TotalesPagosMes.class));

        try (var reloj = mockStatic(LocalDate.class, CALLS_REAL_METHODS)) {
            reloj.when(LocalDate::now).thenReturn(hoy);
            var dashboard = reportesService.obtenerDashboard();

            assertEquals(0L, dashboard.getAlquileresActivos());
            assertEquals(0L, dashboard.getAlquileresFinalizanManiana());
            assertEquals(0L, dashboard.getVideojuegosAlquilados());
        }
    }

    private String consulta(String metodo, Class<?>... parametros) throws NoSuchMethodException {
        Query query = ReportesRepository.class.getMethod(metodo, parametros).getAnnotation(Query.class);
        return normalizar(query.value());
    }

    private String normalizar(String consulta) {
        return consulta.strip().replaceAll("\\s+", " ");
    }
}
