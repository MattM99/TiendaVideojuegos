package ProyectoFinalTienda.TiendaVideojuegos.services;

import ProyectoFinalTienda.TiendaVideojuegos.repositories.ReportesRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ReportesRankingsTest {

    @Mock
    private ReportesRepository reportesRepository;

    @InjectMocks
    private ReportesService reportesService;

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            obtenerTopJuegos       | v.titulo                        | SUM(d.cantidad)      | v.titulo
            obtenerTopGeneros     | v.genero                        | SUM(d.cantidad)      | v.genero
            obtenerTopPlataformas | i.plataforma                    | SUM(d.cantidad)      | i.plataforma
            obtenerTopClientes    | p.id, p.dni, p.nombre, p.apellido | COUNT(a.alquilerId)  | p.id
            """)
    void conservaLaAgrupacionYElOrdenPrincipalYResuelveEmpates(
            String metodo, String agrupacion, String agregado, String desempate
    ) throws NoSuchMethodException {
        String consulta = consulta(metodo);
        String ordenEsperado = "GROUP BY " + agrupacion + " ORDER BY " + agregado + " DESC, " + desempate + " ASC";

        assertTrue(consulta.endsWith(ordenEsperado), consulta);
    }

    @Test
    void elRankingDeJuegosSumaUnidadesDeTodasLasPlataformasPorTitulo() throws NoSuchMethodException {
        String agrupacionPorTitulo = """
                SELECT v.titulo AS titulo, SUM(d.cantidad) AS cantidad
                FROM DetalleAlquilerEntity d
                JOIN d.inventarioItem i
                JOIN i.videojuego v
                GROUP BY v.titulo
                ORDER BY
                """.strip().replaceAll("\\s+", " ");

        assertTrue(consulta("obtenerTopJuegos").startsWith(agrupacionPorTitulo));
    }

    @Test
    void solicitaSoloLosTresPrimerosResultadosDeCadaRanking() {
        PageRequest topTres = PageRequest.of(0, 3);

        reportesService.obtenerTopJuegos();
        reportesService.obtenerTopGeneros();
        reportesService.obtenerTopPlataformas();
        reportesService.obtenerTopClientes();

        verify(reportesRepository).obtenerTopJuegos(topTres);
        verify(reportesRepository).obtenerTopGeneros(topTres);
        verify(reportesRepository).obtenerTopPlataformas(topTres);
        verify(reportesRepository).obtenerTopClientes(topTres);
    }

    private String consulta(String metodo) throws NoSuchMethodException {
        Query query = ReportesRepository.class.getMethod(metodo, Pageable.class).getAnnotation(Query.class);
        return query.value().strip().replaceAll("\\s+", " ");
    }
}
