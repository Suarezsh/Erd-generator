const DiagramRenderer = {
    canvas: null,
    tables: [],
    zoom: 1,
    draggedTable: null,
    dragStartX: 0,
    dragStartY: 0,
    tableStartX: 0,
    tableStartY: 0,
    isDragging: false,

    init(canvasElement) {
        this.canvas = canvasElement;
        this.setupEventListeners();
    },

    setupEventListeners() {
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('mouseup', (e) => this.onMouseUp(e));
        
        this.canvas.addEventListener('wheel', (e) => {
            if (e.ctrlKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.1 : 0.1;
                this.setZoom(this.zoom + delta);
            }
        });
    },

    setZoom(level) {
        this.zoom = Math.max(0.25, Math.min(2, level));
        document.getElementById('zoom-level').textContent = Math.round(this.zoom * 100) + '%';
        
        const container = this.canvas;
        container.style.transform = `scale(${this.zoom})`;
        container.style.transformOrigin = 'top left';
        container.style.width = (100 / this.zoom * 100) + '%';
        container.style.height = (100 / this.zoom * 100) + '%';
    },

    zoomIn() {
        this.setZoom(this.zoom + 0.1);
    },

    zoomOut() {
        this.setZoom(this.zoom - 0.1);
    },

    fitView() {
        if (this.tables.length === 0) return;
        
        const minX = Math.min(...this.tables.map(t => t.x));
        const maxX = Math.max(...this.tables.map(t => t.x + 180));
        const minY = Math.min(...this.tables.map(t => t.y));
        const maxY = Math.max(...this.tables.map(t => t.y + 28 + t.columns.length * 24));
        
        const container = this.canvas.parentElement;
        const containerWidth = container.clientWidth - 100;
        const containerHeight = container.clientHeight - 100;
        
        const diagramWidth = maxX - minX + 100;
        const diagramHeight = maxY - minY + 100;
        
        const scaleX = containerWidth / diagramWidth;
        const scaleY = containerHeight / diagramHeight;
        const scale = Math.min(scaleX, scaleY, 1);
        
        this.setZoom(Math.max(0.25, Math.min(1.5, scale)));
        
        this.render();
    },

    clear() {
        this.tables = [];
        this.canvas.innerHTML = '';
    },

    setTables(tables, positions = {}) {
        this.tables = tables.map((table, index) => {
            const existing = this.tables.find(t => t.name === table.name);
            return {
                ...table,
                x: positions[table.name]?.x ?? (existing ? existing.x : 30 + (index % 3) * 260),
                y: positions[table.name]?.y ?? (existing ? existing.y : 30 + Math.floor(index / 3) * 220)
            };
        });
        this.render();
    },

    render() {
        if (this.tables.length === 0) {
            this.canvas.innerHTML = `
                <div class="placeholder">
                    <i class="fas fa-diagram-project"></i>
                    <p>Ingresa código SQL o crea tu diagrama</p>
                </div>
            `;
            return;
        }

        let html = '';
        
        html += `<svg class="relationship-svg" style="position:absolute;top:0;left:0;width:${5000 * this.zoom}px;height:${3000 * this.zoom}px;pointer-events:none;overflow:visible;z-index:0;">`;
        html += '<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L0,8 L8,4 z" fill="#6b7280" /></marker><marker id="arrow-hover" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L0,8 L8,4 z" fill="#3b82f6" /></marker><marker id="crow" markerWidth="12" markerHeight="12" refX="0" refY="5" orient="auto"><path d="M0,0 L0,10 M0,0 L10,0 M0,0 L10,10 M0,0 L10,-10" stroke="#6b7280" stroke-width="1.5" fill="none" /></marker></defs>';
        
        const relations = [];
        
        for (const table of this.tables) {
            for (let i = 0; i < table.columns.length; i++) {
                const col = table.columns[i];
                if (col.isForeignKey && col.references && col.references.table) {
                    const targetTable = this.tables.find(t => t.name === col.references.table);
                    if (targetTable) {
                        const targetColIndex = targetTable.columns.findIndex(c => c.name === col.references.column);
                        if (targetColIndex >= 0) {
                            relations.push({
                                fromTable: table,
                                fromIndex: i,
                                toTable: targetTable,
                                toIndex: targetColIndex,
                                column: col,
                                relType: col.references.type || '1:N'
                            });
                        }
                    }
                }
            }
        }
        
        for (const rel of relations) {
            const line = this.calculateRelationshipLine(rel);
            const label = this.getRelationLabel(rel.relType);
            const labelPos = this.getLabelPosition(rel, line);
            
            html += `<path d="${line.d}" class="relationship-line" data-from="${rel.fromTable.name}:${rel.column.name}" data-to="${rel.toTable.name}:${rel.column.references.column}" marker-end="url(#arrow)" />`;
            
            if (label) {
                html += `<text x="${labelPos.x}" y="${labelPos.y}" class="relationship-label" text-anchor="middle">${label}</text>`;
            }
            
            if (rel.relType.includes('0') || rel.relType === '0:1' || rel.relType === '0:N') {
                html += `<circle cx="${line.startX}" cy="${line.startY}" r="4" fill="none" stroke="#6b7280" stroke-width="2" />`;
            }
        }
        
        html += '</svg>';

        html += '<div class="diagram-content">';
        
        for (const table of this.tables) {
            html += this.renderTable(table);
        }
        
        html += '</div>';

        this.canvas.innerHTML = html;
        
        this.attachTableEvents();
        this.attachRelationshipEvents();
    },

    getRelationLabel(relType) {
        const labels = {
            '1:1': '1:1',
            '1:N': '1:N',
            '1:0': '1:0',
            '1:0N': '1:0..*',
            '0:1': '0:1',
            '0:N': '0:N',
            '0:0N': '0:0..*',
            'N:1': 'N:1',
            'N:N': 'N:N',
            'N:0': 'N:0',
            '0:1N': '0:1..*',
            'N:0N': 'N:0..*'
        };
        return labels[relType] || relType;
    },

    getLabelPosition(rel, line) {
        const midX = (line.startX + line.endX) / 2;
        const midY = (line.startY + line.endY) / 2;
        return { x: midX, y: midY - 8 };
    },

    calculateRelationshipLine(rel) {
        const fromTable = rel.fromTable;
        const toTable = rel.toTable;
        const fromIndex = rel.fromIndex;
        const toIndex = rel.toIndex;
        
        const HEADER_HEIGHT = 28;
        const ROW_HEIGHT = 24;
        const TABLE_WIDTH = 180;
        
        const fromX = fromTable.x + TABLE_WIDTH;
        const fromY = fromTable.y + HEADER_HEIGHT + fromIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
        
        let toX, toY;
        
        if (toTable === fromTable) {
            toX = fromTable.x + TABLE_WIDTH;
            toY = fromTable.y + HEADER_HEIGHT + toIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
            
            if (toIndex > fromIndex) {
                return {
                    d: `M ${fromX} ${fromY} C ${fromX + 50} ${fromY}, ${toX + 50} ${toY}, ${toX - 10} ${toY}`,
                    startX: fromX, startY: fromY, endX: toX - 10, endY: toY
                };
            } else {
                return {
                    d: `M ${fromX} ${fromY} C ${fromX + 50} ${fromY}, ${toX + 50} ${toY}, ${toX - 10} ${toY}`,
                    startX: fromX, startY: fromY, endX: toX - 10, endY: toY
                };
            }
        }
        
        const fromRight = fromTable.x + TABLE_WIDTH;
        const toLeft = toTable.x;
        
        toY = toTable.y + HEADER_HEIGHT + toIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
        
        if (toLeft > fromRight + 50) {
            toX = toLeft;
            const midX = (fromRight + toLeft) / 2;
            return {
                d: `M ${fromRight} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX - 8} ${toY}`,
                startX: fromRight, startY: fromY, endX: toX - 8, endY: toY
            };
        } else if (toLeft < fromTable.x - 50) {
            toX = toTable.x + TABLE_WIDTH;
            return {
                d: `M ${fromRight} ${fromY} C ${fromRight + 60} ${fromY}, ${toX + 60} ${toY}, ${toX - 8} ${toY}`,
                startX: fromRight, startY: fromY, endX: toX - 8, endY: toY
            };
        } else {
            toX = toTable.x + TABLE_WIDTH;
            if (toTable.y > fromTable.y) {
                return {
                    d: `M ${fromRight} ${fromY} C ${fromRight + 40} ${fromY}, ${fromRight + 40} ${fromY + 30}, ${toX - 8} ${toY}`,
                    startX: fromRight, startY: fromY, endX: toX - 8, endY: toY
                };
            } else {
                return {
                    d: `M ${fromRight} ${fromY} C ${fromRight + 40} ${fromY}, ${fromRight + 40} ${toY - 30}, ${toX - 8} ${toY}`,
                    startX: fromRight, startY: fromY, endX: toX - 8, endY: toY
                };
            }
        }
    },

    renderTable(table) {
        const rowsHtml = table.columns.map((col, index) => `
            <div class="table-row" data-table="${table.name}" data-column="${col.name}" data-index="${index}">
                <span class="column-info">
                    ${col.isPrimaryKey ? '<i class="fas fa-key pk-icon" title="Primary Key"></i>' : ''}
                    ${col.isForeignKey ? '<i class="fas fa-link fk-icon" title="Foreign Key"></i>' : ''}
                    ${col.isUnique ? '<i class="fas fa-star unique-icon" title="Unique"></i>' : ''}
                    ${col.autoIncrement ? '<i class="fas fa-plus-circle ai-icon" title="Auto Increment"></i>' : ''}
                    <span class="column-name">${col.name}</span>
                </span>
                <span class="column-type">${col.type}</span>
            </div>
        `).join('');

        return `
            <div class="diagram-table" data-table="${table.name}" 
                 style="left:${table.x}px;top:${table.y}px;position:absolute;z-index:1;">
                <div class="table-header" data-table="${table.name}">
                    <i class="fas fa-table table-icon"></i>
                    ${table.name}
                </div>
                <div class="table-body">
                    ${rowsHtml}
                </div>
            </div>
        `;
    },

    attachTableEvents() {
        const tableElements = this.canvas.querySelectorAll('.diagram-table');
        
        tableElements.forEach(el => {
            const header = el.querySelector('.table-header');
            
            header.addEventListener('mousedown', (e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();
                
                const tableName = el.dataset.table;
                this.draggedTable = this.tables.find(t => t.name === tableName);
                this.isDragging = true;
                
                this.dragStartX = e.clientX;
                this.dragStartY = e.clientY;
                this.tableStartX = this.draggedTable.x;
                this.tableStartY = this.draggedTable.y;
                
                header.style.cursor = 'grabbing';
                el.style.zIndex = '100';
            });
            
            const rows = el.querySelectorAll('.table-row');
            rows.forEach(row => {
                row.addEventListener('dblclick', (e) => {
                    const tableName = row.dataset.table;
                    const columnName = row.dataset.column;
                    if (window.App && window.App.editColumn) {
                        window.App.editColumn(tableName, columnName);
                    }
                });
            });
            
            header.addEventListener('dblclick', (e) => {
                const tableName = header.dataset.table;
                if (window.App && window.App.editTable) {
                    window.App.editTable(tableName);
                }
            });
        });
    },

    attachRelationshipEvents() {
        const lines = this.canvas.querySelectorAll('.relationship-line');
        lines.forEach(line => {
            line.addEventListener('mouseenter', () => {
                line.setAttribute('marker-end', 'url(#arrow-hover)');
                line.style.stroke = '#3b82f6';
                line.style.strokeWidth = '3';
            });
            line.addEventListener('mouseleave', () => {
                line.setAttribute('marker-end', 'url(#arrow)');
                line.style.stroke = '#6b7280';
                line.style.strokeWidth = '2';
            });
        });
    },

    onMouseMove(e) {
        if (this.draggedTable && this.isDragging) {
            const deltaX = e.clientX - this.dragStartX;
            const deltaY = e.clientY - this.dragStartY;
            
            this.draggedTable.x = Math.max(0, this.tableStartX + deltaX);
            this.draggedTable.y = Math.max(0, this.tableStartY + deltaY);
            
            this.render();
        }
    },

    onMouseUp(e) {
        if (this.draggedTable && this.isDragging) {
            this.isDragging = false;
            
            const tables = this.canvas.querySelectorAll('.diagram-table');
            tables.forEach(t => {
                t.style.zIndex = '';
                const header = t.querySelector('.table-header');
                if (header) header.style.cursor = 'move';
            });
            
            if (window.App) {
                window.App.savePositions();
            }
            
            this.draggedTable = null;
        }
    },

    getTablePositions() {
        const positions = {};
        for (const table of this.tables) {
            positions[table.name] = { x: table.x, y: table.y };
        }
        return positions;
    },

    exportToSVG() {
        const svgContent = this.canvas.querySelector('.relationship-svg');
        let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${this.canvas.scrollWidth}" height="${this.canvas.scrollHeight}">`;
        
        if (svgContent) {
            svg += svgContent.outerHTML;
        }
        
        const tables = this.canvas.querySelectorAll('.diagram-table');
        tables.forEach(table => {
            svg += table.outerHTML;
        });
        
        svg += '</svg>';
        return svg;
    },

    async exportToPNG() {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            canvas.width = this.canvas.scrollWidth * 2;
            canvas.height = this.canvas.scrollHeight * 2;
            
            ctx.scale(2, 2);
            ctx.fillStyle = '#0f0f1a';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const tableElements = this.canvas.querySelectorAll('.diagram-table');
            
            ctx.fillStyle = '#1f2937';
            ctx.strokeStyle = '#374151';
            ctx.font = '14px Segoe UI';
            
            tableElements.forEach(el => {
                const rect = el.getBoundingClientRect();
                const canvasRect = this.canvas.getBoundingClientRect();
                const x = (rect.left - canvasRect.left);
                const y = (rect.top - canvasRect.top);
                const w = rect.width;
                const h = rect.height;
                
                ctx.fillStyle = '#3b82f6';
                ctx.fillRect(x, y, w, 38);
                
                ctx.fillStyle = '#1f2937';
                ctx.fillRect(x, y + 38, w, h - 38);
                ctx.strokeRect(x, y, w, h);
            });
            
            resolve(canvas.toDataURL('image/png'));
        });
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DiagramRenderer;
}
