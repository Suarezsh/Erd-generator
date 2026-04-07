<!-- PROJECT BADGE -->
<div align="center">
  <img src="https://img.shields.io/badge/ERD-Generator-blue?style=for-the-badge&logo=database" alt="ERD Generator">
  <img src="https://img.shields.io/badge/Version-1.0.0-green?style=for-the-badge" alt="Version">
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License">
  <br><br>
  <img src="https://img.shields.io/badge/HTML5-orange?style=for-the-badge&logo=html5" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-blue?style=for-the-badge&logo=css3" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-yellow?style=for-the-badge&logo=javascript" alt="JavaScript">
</div>

<!-- PROJECT LOGO -->
<div align="center">
  <img src="img/image.png" alt="ERD Generator Preview" width="100%">
</div>

---

# ERD Generator - SQL to Entity Relationship Diagram

**ERD Generator** is a powerful web-based tool that allows you to convert MySQL code to Entity-Relationship diagrams and vice versa. Design your database visually or generate SQL code from your diagrams with ease.

---

## Features

### Two-Way Conversion

- **SQL to Diagram**: Paste your MySQL code and instantly generate a visual ERD
- **Diagram to SQL**: Create tables visually and generate ready-to-use MySQL code

### Visual Table Editor

- Create and edit tables with custom columns
- Support for all MySQL data types (INT, VARCHAR, TEXT, DATETIME, DECIMAL, BOOLEAN, JSON, BLOB, etc.)
- Define Primary Keys (PK) and Foreign Keys (FK)
- Set Auto Increment for numeric columns
- Configure NULL/NOT NULL constraints

### Relationship Management

- Visual relationship lines connecting tables
- Support for all relationship types:
  - One to One (1:1)
  - One to Many (1:N)
  - Zero to One (0:1)
  - Zero to Many (0:N)
  - Many to Many (N:N)
  - And more...

### Interactive Diagram

- Drag and drop tables to reposition them
- Zoom in/out to scale the entire diagram
- Export to PNG and SVG formats
- Copy generated SQL to clipboard

### Auto-Save

- Automatically saves your work to localStorage
- Your diagrams and SQL input are preserved between sessions

---

## Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Edge, Safari)
- No server required - runs entirely in the browser

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Suarezsh/Erd-generator.git
   ```

2. Navigate to the project folder:
   ```bash
   cd erd-generator
   ```

3. Open `index.html` in your browser

### Usage

#### Mode 1: SQL to Diagram

1. Click on **SQL → Diagrama** button
2. Paste your MySQL CREATE TABLE statements in the input area
3. Click **Generar Diagrama** to visualize your database structure

#### Mode 2: Diagram to SQL

1. Click on **Diagrama → SQL** button
2. Create new tables using the form:
   - Enter table name
   - Add columns with name, type, key type, and nullability
   - Add relationships between tables
3. The SQL code is generated in real-time as you make changes

---

## Project Structure

```
erd-generator/
├── index.html          # Main HTML file
├── css/
│   └── style.css       # All styles
├── js/
│   ├── app.js          # Main application logic
│   ├── parser.js       # SQL parser
│   ├── diagram.js      # Diagram renderer
│   └── generator.js    # SQL generator
└── img/
    └── image.png       # Preview image
```

---

## Supported SQL Features

### Data Types

| Category | Types |
|----------|-------|
| Integers | INT, BIGINT, SMALLINT, TINYINT, MEDIUMINT |
| Strings | VARCHAR, CHAR, TEXT, LONGTEXT, TINYTEXT |
| Numbers | DECIMAL, FLOAT, DOUBLE |
| Dates | DATE, DATETIME, TIMESTAMP, TIME, YEAR |
| Boolean | BOOLEAN, BOOL |
| Binary | BLOB, TINYBLOB, MEDIUMBLOB, LONGBLOB |
| Other | JSON, ENUM, SET, BINARY, VARBINARY, BIT |

### Constraints

- PRIMARY KEY
- FOREIGN KEY
- UNIQUE
- NOT NULL
- AUTO_INCREMENT
- DEFAULT values

---

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Zoom In | Click + button |
| Zoom Out | Click - button |
| Fit View | Click fit button |

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## Author

**Suarezsh**
- GitHub: [@Suarezsh](https://github.com/Suarezsh)

---

## Acknowledgments

- Font Awesome for icons
- Mermaid.js for diagram rendering
- All contributors and users of this project

---

<div align="center">
  <sub>Made with love and code</sub>
</div>
