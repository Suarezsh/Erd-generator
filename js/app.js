const App = {
    currentMode: 'sql-to-diagram',
    tables: [],
    positions: {},
    zoom: 1,
    editingTable: null,
    diagramStorageKey: 'erd_diagram_data',
    sqlInputStorageKey: 'erd_sql_input',

    init() {
        this.loadFromStorage();
        this.bindEvents();
        DiagramRenderer.init(document.getElementById('diagram-canvas'));
        this.updateTableSelects();
        this.renderFromStorage();
    },

    bindEvents() {
        document.getElementById('btn-sql-to-diagram').addEventListener('click', () => this.switchMode('sql-to-diagram'));
        document.getElementById('btn-diagram-to-sql').addEventListener('click', () => this.switchMode('diagram-to-sql'));
        
        document.getElementById('btn-generate-diagram').addEventListener('click', () => this.generateFromSQL());
        document.getElementById('btn-clear-sql').addEventListener('click', () => this.clearSQLInput());
        document.getElementById('btn-load-example').addEventListener('click', () => this.loadExample());
        
        document.getElementById('btn-add-column').addEventListener('click', () => this.addColumn());
        document.getElementById('btn-save-table').addEventListener('click', () => this.saveTable());
        document.getElementById('btn-add-relation').addEventListener('click', () => this.addRelation());
        document.getElementById('btn-generate-sql').addEventListener('click', () => this.generateFromDiagram());
        document.getElementById('btn-clear-diagram').addEventListener('click', () => this.clearDiagram());
        
        document.getElementById('btn-zoom-in').addEventListener('click', () => DiagramRenderer.zoomIn());
        document.getElementById('btn-zoom-out').addEventListener('click', () => DiagramRenderer.zoomOut());
        document.getElementById('btn-fit-view').addEventListener('click', () => DiagramRenderer.fitView());
        
        document.getElementById('btn-export-png').addEventListener('click', () => this.exportPNG());
        document.getElementById('btn-export-svg').addEventListener('click', () => this.exportSVG());
        document.getElementById('btn-export-sql').addEventListener('click', () => this.exportSQL());
        
        document.getElementById('btn-close-output').addEventListener('click', () => this.closeOutput());
        
        document.getElementById('rel-from-table').addEventListener('change', (e) => this.updateColumnSelects('from'));
        document.getElementById('rel-to-table').addEventListener('change', (e) => this.updateColumnSelects('to'));
        
        document.getElementById('new-table-name').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveTable();
        });

        document.getElementById('btn-close-edit').addEventListener('click', () => this.closeEditModal());
        document.getElementById('btn-cancel-edit').addEventListener('click', () => this.closeEditModal());
        document.getElementById('btn-save-edit').addEventListener('click', () => this.saveTableEdit());
        document.getElementById('btn-edit-add-column').addEventListener('click', () => this.addEditColumn());

        document.getElementById('sql-input').addEventListener('input', () => {
            this.saveSQLInput();
        });
    },

    switchMode(mode) {
        this.currentMode = mode;
        
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(mode === 'sql-to-diagram' ? 'btn-sql-to-diagram' : 'btn-diagram-to-sql').classList.add('active');
        
        document.querySelectorAll('.panel').forEach(panel => panel.classList.remove('active'));
        
        if (mode === 'sql-to-diagram') {
            document.getElementById('sql-input-panel').classList.add('active');
            this.loadSQLInput();
        } else {
            document.getElementById('diagram-builder-panel').classList.add('active');
            this.loadDiagramData();
            this.addColumn();
        }
    },

    generateFromSQL() {
        const sql = document.getElementById('sql-input').value;
        
        if (!sql.trim()) {
            this.showToast('Por favor ingresa código SQL', 'error');
            return;
        }
        
        const result = SQLParser.parse(sql);
        
        if (result.error) {
            this.showToast(result.error, 'error');
            return;
        }
        
        if (result.tables.length === 0) {
            this.showToast('No se encontraron tablas en el código SQL', 'error');
            return;
        }
        
        this.tables = result.tables;
        this.autoPositionTables();
        DiagramRenderer.setTables(this.tables, this.positions);
        this.updateTablesList();
        this.updateTableSelects();
        this.updateRealtimeSQL();
        this.saveDiagramData();
        this.showToast(`${result.tables.length} tabla(s) generada(s)`, 'success');
    },

    autoPositionTables() {
        const cols = 3;
        const tableWidth = 220;
        const tableGapX = 40;
        const tableGapY = 40;
        
        this.tables.forEach((table, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            
            if (!this.positions[table.name]) {
                table.x = 30 + col * (tableWidth + tableGapX);
                table.y = 30 + row * (200 + tableGapY);
            }
            this.positions[table.name] = { x: table.x, y: table.y };
        });
    },

    clearSQLInput() {
        document.getElementById('sql-input').value = '';
        this.saveSQLInput();
    },

    loadExample() {
        const example = `CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categorias (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(50) NOT NULL,
    descripcion TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE productos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    stock INT DEFAULT 0,
    categoria_id INT,
    proveedor_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id),
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id)
);

CREATE TABLE proveedores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    email VARCHAR(100),
    direccion TEXT
);

CREATE TABLE ordenes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    status ENUM('pendiente','procesando','completado','cancelado') DEFAULT 'pendiente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE orden_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    orden_id INT NOT NULL,
    producto_id INT NOT NULL,
    cantidad INT NOT NULL,
    precio DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (orden_id) REFERENCES ordenes(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);`;
        
        document.getElementById('sql-input').value = example;
        this.saveSQLInput();
    },

    addColumn() {
        const columnRow = document.createElement('div');
        columnRow.className = 'column-row';
        columnRow.innerHTML = `
            <input type="text" placeholder="Nombre columna" class="col-name">
            <select class="col-type">
                <option value="INT">INT</option>
                <option value="BIGINT">BIGINT</option>
                <option value="SMALLINT">SMALLINT</option>
                <option value="TINYINT">TINYINT</option>
                <option value="VARCHAR(255)">VARCHAR</option>
                <option value="TEXT">TEXT</option>
                <option value="LONGTEXT">LONGTEXT</option>
                <option value="DATETIME">DATETIME</option>
                <option value="DATE">DATE</option>
                <option value="TIMESTAMP">TIMESTAMP</option>
                <option value="DECIMAL(10,2)">DECIMAL</option>
                <option value="FLOAT">FLOAT</option>
                <option value="BOOLEAN">BOOLEAN</option>
                <option value="JSON">JSON</option>
                <option value="BLOB">BLOB</option>
            </select>
            <select class="col-key">
                <option value="">---</option>
                <option value="PK">PK</option>
                <option value="FK">FK</option>
            </select>
            <select class="col-null">
                <option value="YES">NULL</option>
                <option value="NO">NOT NULL</option>
            </select>
            <button class="remove-btn"><i class="fas fa-times"></i></button>
        `;
        
        columnRow.querySelector('.remove-btn').addEventListener('click', () => {
            columnRow.remove();
        });
        
        document.getElementById('columns-list').appendChild(columnRow);
    },

    saveTable() {
        const tableName = document.getElementById('new-table-name').value.trim();
        
        if (!tableName) {
            this.showToast('Ingresa el nombre de la tabla', 'error');
            return;
        }
        
        if (this.tables.find(t => t.name === tableName)) {
            this.showToast('Ya existe una tabla con ese nombre', 'error');
            return;
        }
        
        const columnRows = document.querySelectorAll('.column-row');
        const columns = [];
        
        columnRows.forEach(row => {
            const name = row.querySelector('.col-name').value.trim();
            const type = row.querySelector('.col-type').value;
            const key = row.querySelector('.col-key').value;
            const isNull = row.querySelector('.col-null').value === 'YES';
            
            if (name) {
                columns.push({
                    name: name,
                    type: type,
                    isPrimaryKey: key === 'PK',
                    isForeignKey: key === 'FK',
                    isNullable: isNull || key === 'FK',
                    autoIncrement: key === 'PK',
                    isUnique: false,
                    defaultValue: null,
                    references: key === 'FK' ? { table: '', column: '', type: '1:N' } : null
                });
            }
        });
        
        if (columns.length === 0) {
            this.showToast('Agrega al menos una columna', 'error');
            return;
        }
        
        const col = Math.floor(this.tables.length / 3);
        const row = this.tables.length % 3;
        
        const newTable = {
            name: tableName,
            columns: columns,
            x: 30 + row * 260,
            y: 30 + col * 220
        };
        
        this.tables.push(newTable);
        this.positions[tableName] = { x: newTable.x, y: newTable.y };
        
        DiagramRenderer.setTables(this.tables, this.positions);
        this.updateTablesList();
        this.updateTableSelects();
        this.updateRealtimeSQL();
        this.saveDiagramData();
        
        document.getElementById('new-table-name').value = '';
        document.getElementById('columns-list').innerHTML = '';
        
        this.addColumn();
        
        this.showToast('Tabla guardada correctamente', 'success');
    },

    addRelation() {
        const fromTable = document.getElementById('rel-from-table').value;
        const fromColumn = document.getElementById('rel-from-column').value;
        const relType = document.getElementById('rel-type').value;
        const toTable = document.getElementById('rel-to-table').value;
        const toColumn = document.getElementById('rel-to-column').value;
        
        if (!fromTable || !fromColumn || !toTable || !toColumn) {
            this.showToast('Completa todos los campos de relación', 'error');
            return;
        }
        
        const table = this.tables.find(t => t.name === fromTable);
        if (!table) return;
        
        const column = table.columns.find(c => c.name === fromColumn);
        if (column) {
            column.isForeignKey = true;
            column.references = {
                table: toTable,
                column: toColumn,
                type: relType
            };
        }
        
        DiagramRenderer.setTables(this.tables, this.positions);
        this.updateRealtimeSQL();
        this.saveDiagramData();
        this.showToast('Relación agregada', 'success');
    },

    generateFromDiagram() {
        if (this.tables.length === 0) {
            this.showToast('No hay tablas para generar SQL', 'error');
            return;
        }
        
        const sql = SQLGenerator.generate(this.tables);
        this.showSQLOutput(sql);
    },

    clearDiagram() {
        this.tables = [];
        this.positions = {};
        DiagramRenderer.clear();
        this.updateTablesList();
        this.updateTableSelects();
        this.closeOutput();
        this.saveDiagramData();
        this.showToast('Diagrama limpiado', 'success');
    },

    updateTablesList() {
        const count = document.getElementById('table-count');
        count.textContent = this.tables.length;
        
        const list = document.getElementById('tables-list');
        list.innerHTML = this.tables.map((table, index) => `
            <li data-index="${index}">
                <span><i class="fas fa-table table-icon"></i> ${table.name} <small>(${table.columns.length})</small></span>
                <button class="delete-table-btn" data-index="${index}">
                    <i class="fas fa-trash"></i>
                </button>
            </li>
        `).join('');
        
        list.querySelectorAll('.delete-table-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.dataset.index);
                this.deleteTable(index);
            });
        });
        
        list.querySelectorAll('li').forEach(li => {
            li.addEventListener('dblclick', () => {
                const index = parseInt(li.dataset.index);
                this.editTable(this.tables[index].name);
            });
        });
    },

    deleteTable(index) {
        const tableName = this.tables[index].name;
        this.tables.splice(index, 1);
        delete this.positions[tableName];
        
        this.tables.forEach(table => {
            table.columns.forEach(col => {
                if (col.isForeignKey && col.references && col.references.table === tableName) {
                    col.isForeignKey = false;
                    col.references = null;
                }
            });
        });
        
        DiagramRenderer.setTables(this.tables, this.positions);
        this.updateTablesList();
        this.updateTableSelects();
        this.updateRealtimeSQL();
        this.saveDiagramData();
        this.showToast('Tabla eliminada', 'success');
    },

    editTable(tableName) {
        const table = this.tables.find(t => t.name === tableName);
        if (!table) return;
        
        this.editingTable = tableName;
        
        document.getElementById('edit-table-name').value = table.name;
        
        const list = document.getElementById('edit-columns-list');
        list.innerHTML = '';
        
        table.columns.forEach(col => {
            this.renderEditColumn(col);
        });
        
        document.getElementById('edit-modal').classList.remove('hidden');
    },

    renderEditColumn(col) {
        const list = document.getElementById('edit-columns-list');
        const row = document.createElement('div');
        row.className = 'edit-column-row';
        
        const isIntType = /INT|TINYINT|SMALLINT|MEDIUMINT|BIGINT/i.test(col.type);
        
        row.innerHTML = `
            <input type="text" value="${col.name}" placeholder="Nombre" class="col-name">
            <select class="col-type">
                <option value="INT" ${col.type === 'INT' ? 'selected' : ''}>INT</option>
                <option value="BIGINT" ${col.type === 'BIGINT' ? 'selected' : ''}>BIGINT</option>
                <option value="SMALLINT" ${col.type === 'SMALLINT' ? 'selected' : ''}>SMALLINT</option>
                <option value="TINYINT" ${col.type === 'TINYINT' ? 'selected' : ''}>TINYINT</option>
                <option value="VARCHAR(255)" ${col.type.startsWith('VARCHAR') ? 'selected' : ''}>VARCHAR</option>
                <option value="TEXT" ${col.type === 'TEXT' ? 'selected' : ''}>TEXT</option>
                <option value="LONGTEXT" ${col.type === 'LONGTEXT' ? 'selected' : ''}>LONGTEXT</option>
                <option value="DATETIME" ${col.type === 'DATETIME' ? 'selected' : ''}>DATETIME</option>
                <option value="DATE" ${col.type === 'DATE' ? 'selected' : ''}>DATE</option>
                <option value="TIMESTAMP" ${col.type === 'TIMESTAMP' ? 'selected' : ''}>TIMESTAMP</option>
                <option value="DECIMAL(10,2)" ${col.type.startsWith('DECIMAL') ? 'selected' : ''}>DECIMAL</option>
                <option value="FLOAT" ${col.type === 'FLOAT' ? 'selected' : ''}>FLOAT</option>
                <option value="BOOLEAN" ${col.type === 'BOOLEAN' ? 'selected' : ''}>BOOLEAN</option>
                <option value="JSON" ${col.type === 'JSON' ? 'selected' : ''}>JSON</option>
                <option value="BLOB" ${col.type === 'BLOB' ? 'selected' : ''}>BLOB</option>
            </select>
            <select class="col-key">
                <option value="">---</option>
                <option value="PK" ${col.isPrimaryKey ? 'selected' : ''}>PK</option>
                <option value="FK" ${col.isForeignKey ? 'selected' : ''}>FK</option>
            </select>
            <div class="ai-checkbox" title="Auto Increment (solo INT)">
                <input type="checkbox" class="col-ai" ${col.autoIncrement ? 'checked' : ''} ${!isIntType ? 'disabled' : ''}>
            </div>
            <select class="col-null">
                <option value="YES" ${col.isNullable ? 'selected' : ''}>NULL</option>
                <option value="NO" ${!col.isNullable ? 'selected' : ''}>NOT NULL</option>
            </select>
            <button class="remove-btn"><i class="fas fa-times"></i></button>
        `;
        
        const typeSelect = row.querySelector('.col-type');
        const aiCheck = row.querySelector('.col-ai');
        
        typeSelect.addEventListener('change', () => {
            const isInt = /INT|TINYINT|SMALLINT|MEDIUMINT|BIGINT/i.test(typeSelect.value);
            aiCheck.disabled = !isInt;
            if (!isInt) aiCheck.checked = false;
        });
        
        const keySelect = row.querySelector('.col-key');
        keySelect.addEventListener('change', () => {
            if (keySelect.value === 'PK') {
                const isInt = /INT|TINYINT|SMALLINT|MEDIUMINT|BIGINT/i.test(typeSelect.value);
                if (isInt) aiCheck.checked = true;
            }
        });
        
        row.querySelector('.remove-btn').addEventListener('click', () => row.remove());
        list.appendChild(row);
    },

    addEditColumn() {
        this.renderEditColumn({ 
            name: '', 
            type: 'INT', 
            isPrimaryKey: false, 
            isForeignKey: false, 
            isNullable: true,
            autoIncrement: false
        });
    },

    closeEditModal() {
        document.getElementById('edit-modal').classList.add('hidden');
        this.editingTable = null;
    },

    saveTableEdit() {
        if (!this.editingTable) return;
        
        const tableName = document.getElementById('edit-table-name').value.trim();
        if (!tableName) {
            this.showToast('Ingresa el nombre de la tabla', 'error');
            return;
        }
        
        const oldName = this.editingTable;
        const tableIndex = this.tables.findIndex(t => t.name === oldName);
        if (tableIndex === -1) return;
        
        const columnRows = document.querySelectorAll('#edit-columns-list .edit-column-row');
        const columns = [];
        
        columnRows.forEach(row => {
            const name = row.querySelector('.col-name').value.trim();
            const type = row.querySelector('.col-type').value;
            const key = row.querySelector('.col-key').value;
            const isNull = row.querySelector('.col-null').value === 'YES';
            const aiCheck = row.querySelector('.col-ai');
            const autoInc = aiCheck && !aiCheck.disabled && aiCheck.checked;
            
            if (name) {
                const existingCol = this.tables[tableIndex].columns.find(c => c.name === name);
                columns.push({
                    name: name,
                    type: type,
                    isPrimaryKey: key === 'PK',
                    isForeignKey: key === 'FK' || (existingCol ? existingCol.isForeignKey : false),
                    isNullable: isNull || key === 'FK',
                    autoIncrement: autoInc || key === 'PK',
                    isUnique: existingCol ? existingCol.isUnique : false,
                    defaultValue: existingCol ? existingCol.defaultValue : null,
                    references: existingCol && existingCol.references ? existingCol.references : (key === 'FK' ? { table: '', column: '', type: '1:N' } : null)
                });
            }
        });
        
        if (columns.length === 0) {
            this.showToast('La tabla debe tener al menos una columna', 'error');
            return;
        }
        
        this.tables[tableIndex].name = tableName;
        this.tables[tableIndex].columns = columns;
        
        if (oldName !== tableName) {
            this.tables.forEach(t => {
                t.columns.forEach(col => {
                    if (col.references && col.references.table === oldName) {
                        col.references.table = tableName;
                    }
                });
            });
            this.positions[tableName] = this.positions[oldName];
            delete this.positions[oldName];
        }
        
        DiagramRenderer.setTables(this.tables, this.positions);
        this.updateTablesList();
        this.updateTableSelects();
        this.updateRealtimeSQL();
        this.saveDiagramData();
        this.closeEditModal();
        
        this.showToast('Tabla actualizada', 'success');
    },

    editColumn(tableName, columnName) {
        this.editTable(tableName);
    },

    updateTableSelects() {
        const fromTableSelect = document.getElementById('rel-from-table');
        const toTableSelect = document.getElementById('rel-to-table');
        
        const options = '<option value="">Seleccionar tabla</option>' + 
            this.tables.map(t => `<option value="${t.name}">${t.name}</option>`).join('');
        
        fromTableSelect.innerHTML = options;
        toTableSelect.innerHTML = options;
    },

    updateColumnSelects(fromOrTo) {
        const tableSelect = document.getElementById(`rel-${fromOrTo}-table`);
        const columnSelect = document.getElementById(`rel-${fromOrTo}-column`);
        
        const tableName = tableSelect.value;
        const table = this.tables.find(t => t.name === tableName);
        
        if (table) {
            columnSelect.innerHTML = '<option value="">Seleccionar columna</option>' +
                table.columns.map(c => `<option value="${c.name}">${c.name} (${c.type})</option>`).join('');
        } else {
            columnSelect.innerHTML = '<option value="">Seleccionar columna</option>';
        }
    },

    updateRealtimeSQL() {
        if (this.tables.length === 0) {
            this.closeOutput();
            return;
        }
        
        const sql = SQLGenerator.generate(this.tables);
        const output = document.getElementById('sql-output');
        output.textContent = sql;
        document.getElementById('sql-output-panel').classList.remove('hidden');
    },

    showSQLOutput(sql) {
        const panel = document.getElementById('sql-output-panel');
        const output = document.getElementById('sql-output');
        
        output.textContent = sql;
        panel.classList.remove('hidden');
    },

    closeOutput() {
        document.getElementById('sql-output-panel').classList.add('hidden');
    },

    savePositions() {
        this.positions = DiagramRenderer.getTablePositions();
        this.saveDiagramData();
    },

    saveDiagramData() {
        const data = {
            tables: this.tables,
            positions: this.positions
        };
        localStorage.setItem(this.diagramStorageKey, JSON.stringify(data));
    },

    loadDiagramData() {
        try {
            const data = localStorage.getItem(this.diagramStorageKey);
            if (data) {
                const parsed = JSON.parse(data);
                this.tables = parsed.tables || [];
                this.positions = parsed.positions || {};
            }
        } catch (e) {
            console.error('Error loading diagram data:', e);
        }
    },

    saveSQLInput() {
        const sql = document.getElementById('sql-input').value;
        localStorage.setItem(this.sqlInputStorageKey, sql);
    },

    loadSQLInput() {
        try {
            const sql = localStorage.getItem(this.sqlInputStorageKey);
            if (sql) {
                document.getElementById('sql-input').value = sql;
            }
        } catch (e) {
            console.error('Error loading SQL input:', e);
        }
    },

    loadFromStorage() {
        this.loadDiagramData();
        this.loadSQLInput();
    },

    renderFromStorage() {
        if (this.tables.length > 0) {
            DiagramRenderer.setTables(this.tables, this.positions);
            this.updateTablesList();
            this.updateTableSelects();
            this.updateRealtimeSQL();
        }
    },

    async exportPNG() {
        try {
            const dataUrl = await DiagramRenderer.exportToPNG();
            const link = document.createElement('a');
            link.download = 'erd-diagram.png';
            link.href = dataUrl;
            link.click();
            this.showToast('PNG exportado', 'success');
        } catch (e) {
            this.showToast('Error al exportar PNG', 'error');
        }
    },

    exportSVG() {
        const svg = DiagramRenderer.exportToSVG();
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = 'erd-diagram.svg';
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        this.showToast('SVG exportado', 'success');
    },

    exportSQL() {
        if (this.tables.length === 0) {
            this.showToast('No hay SQL para exportar', 'error');
            return;
        }
        
        const sql = SQLGenerator.generate(this.tables);
        navigator.clipboard.writeText(sql).then(() => {
            this.showToast('SQL copiado al portapapeles', 'success');
        }).catch(() => {
            this.showToast('Error al copiar', 'error');
        });
    },

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        
        toast.className = `toast ${type}`;
        toastMessage.textContent = message;
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }
};

window.App = App;

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
