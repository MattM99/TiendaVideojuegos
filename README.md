# GameHub Rentals -- Sistema de Gestión de Alquiler de Videojuegos

![Java](https://img.shields.io/badge/Java-21-red) ![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4-green) ![Angular](https://img.shields.io/badge/Angular-20-red) ![License](https://img.shields.io/badge/license-Educational-blue)

## Índice

- [Descripción](#descripción)
- [Documentación detallada](#documentación-detallada)
- [Características](#características)
- [Funcionalidades](#funcionalidades)
- [Roles y permisos](#roles-y-permisos)
- [Seguridad](#seguridad)
- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Objetivo del sistema](#objetivo-del-sistema)
- [Estructura del proyecto](#estructura-del-proyecto)
- [API REST](#api-rest)
- [Requisitos](#requisitos)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [Tests](#tests)
- [Credenciales iniciales](#credenciales-iniciales)
- [Mejoras futuras](#mejoras-futuras)
- [Autores](#autores)
- [Licencia](#licencia)

## Descripción

GameHub Rentals es una aplicación web desarrollada para administrar una tienda de alquiler de videojuegos. Permite gestionar clientes, usuarios del sistema, videojuegos, alquileres, reservas y pagos siguiendo una arquitectura cliente-servidor basada en una API REST desarrollada con Spring Boot y un frontend en Angular.

Este proyecto fue desarrollado como Trabajo Final Integrador de la carrera de Técnico Universitario en Programación. El objetivo fue aplicar principios de arquitectura cliente-servidor, desarrollo de APIs REST, autenticación con JWT, gestión de bases de datos relacionales y desarrollo de interfaces modernas con Angular.

## Documentación detallada

- [Backend](backend/README.md): configuración, modelo de dominio, reglas de negocio, seguridad, endpoints y tests.
- [Frontend](frontend/README.md): estructura, rutas y permisos, autenticación y servicios.

## Características

- Autenticación con JWT
- Control de stock
- Gestión de reservas con lista de espera
- Reportes administrativos
- Penalizaciones automáticas por atraso
- Arquitectura REST
- Roles y permisos

## Funcionalidades

### Videojuegos

- Alta
- Baja
- Modificación
- Control de stock
- Versiones por consola

### Alquileres

- Registro
- Devolución
- Penalizaciones por atraso
- Historial

### Clientes

- Alta
- Baja
- Modificación

### Lista negra

- Bloqueo manual de clientes, con fecha de finalización
- Los clientes bloqueados no pueden realizar alquileres mientras dure el bloqueo

### Usuarios

- Alta
- Baja (lógica: la cuenta queda en estado BAJA y puede reactivarse)
- Modificación
- Filtros por rol

### Reservas

- Registro en lista de espera por videojuego y plataforma
- Aviso al cliente cuando se libera una copia (notificación simulada por consola)
- Expiración automática de las reservas notificadas que no se retiran
- Control de disponibilidad

### Reportes

- Historial de alquileres
- Alquileres activos
- Alquileres próximos a vencer
- Alquileres realizados durante el mes
- Ingresos mensuales
- Ingresos por penalizaciones
- Promedio de ingresos por alquiler
- Videojuegos alquilados
- Videojuegos más alquilados
- Géneros más alquilados
- Plataformas más alquiladas
- Clientes con mayor actividad

## Roles y permisos

| Rol | Qué puede hacer |
|-----|-----------------|
| **EMPLEADO** | Gestionar clientes, lista negra, videojuegos y alquileres. No accede a reportes, cuentas de usuario ni inventario, y no puede eliminar registros. |
| **ADMINISTRADOR** | Todo lo del empleado, más gestión de cuentas de empleados, inventario, reportes y eliminación de registros. No puede modificar a otros administradores. |
| **FOUNDER** | Todo lo del administrador, y además puede administrar las cuentas de los administradores. |

El rol **FOUNDER** es exclusivo: lo crea el sistema al iniciar y no puede asignarse a ninguna otra cuenta.

## Seguridad

- Autenticación con JWT (validez de 24 horas) y contraseñas encriptadas con BCrypt.
- Las reglas de acceso por rol se aplican en el backend (Spring Security). El frontend solo oculta las opciones que no corresponden a cada rol.
- Un token inválido, vencido o de una cuenta dada de baja es rechazado con un error 401.
- La cuenta FOUNDER está protegida: no puede ser eliminada, dada de baja ni modificada por otros usuarios.
- Los secretos (clave JWT, credenciales de la base de datos y contraseña inicial del FOUNDER) se configuran mediante [variables de entorno](#variables-de-entorno).

## Arquitectura

```mermaid
flowchart LR
    Angular --> SpringBoot
    SpringBoot --> MySQL
```

## Tecnologías

### Backend

- Java 21
- Spring Boot 3
- Spring Security con JWT
- Spring Data JPA / Hibernate
- MySQL
- Swagger / OpenAPI (springdoc)
- Lombok
- Maven

### Frontend

- Angular 20
- TypeScript
- RxJS
- Signals
- HTML
- CSS

### Herramientas

- GitHub
- Postman / Swagger UI
- IntelliJ IDEA / VS Code

## Objetivo del Sistema

- Automatización del registro de alquileres.
- Reducción de errores humanos.
- Mejor control del stock.
- Gestión clara de permisos y roles.
- Base sólida para ampliaciones futuras.

## Estructura del Proyecto

```text
gamehub/
├── backend/
│   └── src/main/java/.../TiendaVideojuegos
│       ├── auth            (login, registro y manejo de errores de seguridad)
│       ├── Jwt             (generación y validación de tokens)
│       ├── config          (seguridad, CORS, Swagger, usuario inicial)
│       ├── controllers
│       ├── dtos
│       ├── exception       (excepciones y manejador global)
│       ├── factories       (notificadores)
│       ├── mappers
│       ├── model           (entidades y enums)
│       ├── repositories
│       └── services
├── frontend/
│   └── src/app
│       ├── alquiler
│       ├── auth            (login, guards y servicio de sesión)
│       ├── bloqueo
│       ├── cuenta
│       ├── interceptors
│       ├── inventario-item
│       ├── persona
│       ├── reportes
│       ├── reserva
│       ├── shared
│       └── videojuego
└── README.md
```

## API REST

La aplicación expone una API REST desarrollada con Spring Boot. Principales recursos:

| Recurso | Descripción |
|---------|-------------|
| `/api/auth` | Inicio de sesión (público) y registro de cuentas (ADMINISTRADOR o superior) |
| `/api/cuenta` | Cuentas de usuario (ADMINISTRADOR o superior). `/api/cuenta/yo` y `/api/cuenta/mi-cuenta/**` están disponibles para cualquier usuario autenticado |
| `/api/personas` | Clientes y datos personales |
| `/api/blacklist` | Lista negra de clientes |
| `/api/videojuegos` | Catálogo de videojuegos |
| `/api/inventario` | Stock por videojuego y plataforma. Las reservas están en `/api/inventario/{id}/reservas` |
| `/api/alquileres` | Alquileres, devoluciones y penalizaciones |
| `/api/reportes` | Reportes administrativos (ADMINISTRADOR o superior) |

### Documentación interactiva (Swagger)

Con el backend en ejecución: <http://localhost:8080/swagger-ui.html>

Para probar los endpoints protegidos: ejecutar `POST /api/auth/login`, copiar el valor de `token` de la respuesta, tocar el botón **Authorize** y pegarlo (sin la palabra `Bearer`).

## Requisitos

- Java 21
- Node.js 22 (o 20.19 o superior)
- MySQL 8 o superior

No hace falta instalar Maven ni Angular CLI: el proyecto incluye Maven Wrapper (`mvnw`) y el CLI se instala con `npm install`.

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/MattM99/TiendaVideojuegos.git
cd TiendaVideojuegos
```

### 2. Base de datos

Con MySQL en ejecución, crear la base de datos:

```sql
CREATE DATABASE TiendaVideojuegos;
```

Las tablas se crean automáticamente al iniciar el backend. Por defecto la aplicación se conecta con el usuario `root` y la contraseña `1234`. Si el MySQL local usa otras credenciales, definir las variables `DB_USER` y `DB_PASSWORD` (ver [Variables de entorno](#variables-de-entorno)) o cambiar los valores por defecto en `backend/src/main/resources/application.properties`.

### 3. Backend

```bash
cd backend
./mvnw spring-boot:run
```

En Windows: `mvnw.cmd spring-boot:run`. El backend queda disponible en <http://localhost:8080>.

### 4. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm start
```

La aplicación queda disponible en <http://localhost:4200>. La URL de la API se configura en `frontend/src/environments/environment.ts`.

## Variables de entorno

Todas son opcionales: si no se definen, se usan valores de demostración pensados para ejecutar el proyecto localmente. En un entorno real deben definirse siempre.

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `JWT_SECRET` | Clave para firmar los tokens (base64, de al menos 32 bytes) | Clave de demostración |
| `DB_USER` | Usuario de MySQL | `root` |
| `DB_PASSWORD` | Contraseña de MySQL | `1234` |
| `FOUNDER_PASSWORD` | Contraseña inicial del usuario FOUNDER | `admin123` |
| `CORS_ORIGIN` | Origen del frontend permitido por el backend | `http://localhost:4200` |


## Credenciales iniciales

Al iniciar la aplicación por primera vez se crea automáticamente el usuario FOUNDER.

| Usuario | Contraseña | Rol |
|---------|------------|-----|
| FOUNDER | admin123 | FOUNDER |

> El usuario FOUNDER no puede ser eliminado, dado de baja ni modificado por otros usuarios.

## Mejoras futuras

- Envío real de notificaciones por email (hoy se simulan por consola).
- Registro de auditoría de las acciones del sistema.
- Tests de integración con una base de datos en memoria.
- Recuperación de contraseña.
- Facturación e impresión de comprobantes.

## Autores

- Matías Mendoza
- Kevin Pedro Falcón
- Nicolás Pettinelli

## Licencia

Proyecto desarrollado con fines educativos.
