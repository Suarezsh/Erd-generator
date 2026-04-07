<!-- BADGES DEL PROYECTO -->
<div align="center">
  <img src="https://img.shields.io/badge/ERD-Generator-blue?style=for-the-badge&logo=database" alt="ERD Generator">
  <img src="https://img.shields.io/badge/Version-1.0.0-green?style=for-the-badge" alt="Version">
  <br><br>
  <img src="https://img.shields.io/badge/HTML5-orange?style=for-the-badge&logo=html5" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-blue?style=for-the-badge&logo=css3" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-yellow?style=for-the-badge&logo=javascript" alt="JavaScript">
</div>

<!-- LOGO DEL PROYECTO -->
<div align="center">
  <img src="img/image.png" alt="Vista previa ERD Generator" width="100%">
</div>

---

# ERD Generator - SQL a Diagrama Entidad-Relacion

**ERD Generator** es una herramienta web poderosa que te permite convertir codigo MySQL en diagramas entidad-relacion y viceversa. Disena tu base de datos visualmente o genera codigo SQL desde tus diagramas con facilidad.

---

## Caracteristicas

### Conversión Bidireccional

- **SQL a Diagrama**: Pega tu codigo MySQL y genera instantaneamente un ERD visual
- **Diagrama a SQL**: Crea tablas visualmente y genera codigo MySQL listo para usar

### Editor Visual de Tablas

- Crear y editar tablas con columnas personalizadas
- Soporte para todos los tipos de datos MySQL (INT, VARCHAR, TEXT, DATETIME, DECIMAL, BOOLEAN, JSON, BLOB, etc.)
- Definir Claves Primarias (PK) y Claves Foraneas (FK)
- Configurar Auto Incremento para columnas numericas
- Configurar restricciones NULL/NOT NULL

### Gestion de Relaciones

- Lineas visuales de relaciones conectando tablas
- Soporte para todos los tipos de relaciones:
  - Uno a Uno (1:1)
  - Uno a Muchos (1:N)
  - Cero a Uno (0:1)
  - Cero a Muchos (0:N)
  - Muchos a Muchos (N:N)
  - Y mas...

### Diagrama Interactivo

- Arrastrar y soltar tablas para reposicionarlas
- Zoom in/out para escalar todo el diagrama
- Exportar a formatos PNG y SVG
- Copiar SQL generado al portapapeles

### Auto-Guardado

- Guarda automaticamente tu trabajo en localStorage
- Tus diagramas y entrada SQL se preservan entre sesiones

---

## Como Comenzar

### Requisitos Previos

- Un navegador moderno (Chrome, Firefox, Edge, Safari)
- No se requiere servidor - funciona completamente en el navegador

### Instalacion

1. Clona el repositorio:
   ```bash
   git clone https://github.com/Suarezsh/Erd-generator.git
   ```

2. Navega a la carpeta del proyecto:
   ```bash
   cd erd-generator
   ```

3. Abre `index.html` en tu navegador

### Uso

#### Modo 1: SQL a Diagrama

1. Haz clic en el boton **SQL → Diagrama**
2. Pega tus sentencias MySQL CREATE TABLE en el area de entrada
3. Haz clic en **Generar Diagrama** para visualizar tu estructura de base de datos

#### Modo 2: Diagrama a SQL

1. Haz clic en el boton **Diagrama → SQL**
2. Crea nuevas tablas usando el formulario:
   - Ingresa el nombre de la tabla
   - Agrega columnas con nombre, tipo, tipo de clave y nulabilidad
   - Agrega relaciones entre tablas
3. El codigo SQL se genera en tiempo real a medida que haces cambios

---

## Estructura del Proyecto

```
erd-generator/
├── index.html          # Archivo HTML principal
├── css/
│   └── style.css       # Todos los estilos
├── js/
│   ├── app.js          # Logica principal de la aplicacion
│   ├── parser.js       # Analizador de SQL
│   ├── diagram.js      # Renderizador del diagrama
│   └── generator.js    # Generador de SQL
└── img/
    └── image.png       # Imagen de vista previa
```

---

## Tipos de Datos SQL Soportados

### Tipos de Datos

| Categoria | Tipos |
|----------|-------|
| Enteros | INT, BIGINT, SMALLINT, TINYINT, MEDIUMINT |
| Cadenas | VARCHAR, CHAR, TEXT, LONGTEXT, TINYTEXT |
| Numeros | DECIMAL, FLOAT, DOUBLE |
| Fechas | DATE, DATETIME, TIMESTAMP, TIME, YEAR |
| Boolean | BOOLEAN, BOOL |
| Binarios | BLOB, TINYBLOB, MEDIUMBLOB, LONGBLOB |
| Otros | JSON, ENUM, SET, BINARY, VARBINARY, BIT |

### Restricciones

- PRIMARY KEY
- FOREIGN KEY
- UNIQUE
- NOT NULL
- AUTO_INCREMENT
- Valores por defecto

---

## Atajos de Teclado

| Accion | Atajo |
|--------|-------|
| Zoom In | Clic en boton + |
| Zoom Out | Clic en boton - |
| Ajustar Vista | Clic en boton ajustar |

---

## Autor

**Suarezsh**
- GitHub: [@Suarezsh](https://github.com/Suarezsh)
