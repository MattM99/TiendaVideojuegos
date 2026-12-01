package ProyectoFinalTienda.TiendaVideojuegos.services;

import ProyectoFinalTienda.TiendaVideojuegos.dtos.responses.*;
import ProyectoFinalTienda.TiendaVideojuegos.model.enums.EstadoAlquiler;
import ProyectoFinalTienda.TiendaVideojuegos.repositories.ReportesRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportesService {

    private final ReportesRepository reportesRepository;

    public DashboardResponse obtenerDashboard() {
        LocalDate hoy  = LocalDate.now();
        LocalDate inicioMes = hoy.withDayOfMonth(1);
        LocalDate finMes = inicioMes.plusMonths(1);
        LocalDateTime inicioMesDateTime = inicioMes.atStartOfDay();
        LocalDateTime finMesDateTime = inicioMes.plusMonths(1).atStartOfDay();

        var totalesPagos = reportesRepository.obtenerTotalesPagosMes(inicioMesDateTime, finMesDateTime);
        long cantidadPagos = totalesPagos.getCantidadPagos();

        return DashboardResponse.builder()
                .totalAlquileres(reportesRepository.contarTotalAlquileres())
                .alquileresActivos(reportesRepository.contarActivos())
                .alquileresFinalizanManiana(reportesRepository.contarFinalizanPronto(hoy.plusDays(1), EstadoAlquiler.EN_CURSO))
                .alquileresMesActual(reportesRepository.contarAlquileresMes(inicioMes, finMes))
                .cantidadPagosMes(cantidadPagos)
                .ingresosMes(reportesRepository.ingresosMes(inicioMesDateTime, finMesDateTime))
                .ingresosPenalizacionesMes(reportesRepository.totalPenalizaciones(inicioMesDateTime, finMesDateTime))
                .promedioPorAlquiler(calcularPromedioPorAlquiler(totalesPagos.getSumaMontos(), cantidadPagos))
                .videojuegosAlquilados(reportesRepository.contarVideojuegosAlquilados())
                .juegosMasAlquilados(obtenerTopJuegos())
                .generosMasAlquilados(obtenerTopGeneros())
                .plataformasMasAlquiladas(obtenerTopPlataformas())
                .clientesFrecuentes(obtenerTopClientes())
                .build();
    }

    private BigDecimal calcularPromedioPorAlquiler(BigDecimal sumaMontos, long cantidadPagos) {
        if (cantidadPagos == 0) {
            return BigDecimal.ZERO;
        }

        return sumaMontos.divide(BigDecimal.valueOf(cantidadPagos), 2, RoundingMode.HALF_UP);
    }

    public List<TopJuegosResponse> obtenerTopJuegos() {
        return reportesRepository.obtenerTopJuegos(
                PageRequest.of(0, 3)
        );
    }

    public List<TopGenerosResponse> obtenerTopGeneros() {
        return reportesRepository.obtenerTopGeneros(
                 PageRequest.of(0, 3)
        );
    }

    public List<TopPlataformasResponse> obtenerTopPlataformas() {
        return reportesRepository.obtenerTopPlataformas(
                 PageRequest.of(0, 3)
        );
    }

    public List<TopClientesResponse> obtenerTopClientes() {
        return reportesRepository.obtenerTopClientes(
                 PageRequest.of(0, 3)
        );
    }
}
