const SQLGenerator = {
    generate(tables) {
        if (!tables || tables.length === 0) {
            return '-- No hay tablas para generar';
        }

        let sql = '';
        const tableNames = tables.map(t => t.name);

        for (const table of tables) {
            sql += this.generateTable(table, tables) + '\n\n';
        }

        sql += '\n-- =============================================\n';
        sql += '-- RELACIONES\n';
        sql += '-- =============================================\n\n';

        const addedRelations = new Set();

        for (const table of tables) {
            for (const col of table.columns) {
                if (col.isForeignKey && col.references) {
                    const refTableExists = tableNames.includes(col.references.table);
                    const relKey = `${table.name}.${col.name}->${col.references.table}.${col.references.column}`;
                    
                    if (refTableExists && !addedRelations.has(relKey)) {
                        addedRelations.add(relKey);
                        const relType = col.references.type || '1:N';
                        sql += `-- ${table.name}.${col.name} -> ${col.references.table}.${col.references.column} (${relType})\n`;
                        sql += this.generateForeignKey(table.name, col) + ';\n\n';
                    }
                }
            }
        }

        return sql.trim();
    },

    generateTable(table, allTables) {
        let sql = `CREATE TABLE ${this.escapeName(table.name)} (\n`;
        
        const columnDefs = [];
        const primaryKeys = [];
        const uniqueConstraints = [];

        for (const col of table.columns) {
            columnDefs.push('    ' + this.generateColumn(col));
            
            if (col.isPrimaryKey) {
                primaryKeys.push(this.escapeName(col.name));
            }
            
            if (col.isUnique && !col.isPrimaryKey) {
                uniqueConstraints.push(this.escapeName(col.name));
            }
        }

        if (primaryKeys.length > 0) {
            columnDefs.push(`    PRIMARY KEY (${primaryKeys.join(', ')})`);
        }

        for (const uniqueCol of uniqueConstraints) {
            columnDefs.push(`    UNIQUE KEY \`unique_${uniqueCol}\` (${uniqueCol})`);
        }

        sql += columnDefs.join(',\n');
        sql += '\n);';

        return sql;
    },

    generateColumn(col) {
        let def = `${this.escapeName(col.name)} ${this.mapType(col.type)}`;

        if (col.autoIncrement) {
            def += ' AUTO_INCREMENT';
        }

        if (!col.isNullable && !col.isPrimaryKey) {
            def += ' NOT NULL';
        }

        if (col.isUnique && !col.isPrimaryKey) {
            def += ' UNIQUE';
        }

        if (col.defaultValue) {
            def += ` DEFAULT ${col.defaultValue}`;
        }

        if (col.comment) {
            def += ` COMMENT '${col.comment}'`;
        }

        if (col.collate) {
            def += ` COLLATE ${col.collate}`;
        }

        return def;
    },

    generateForeignKey(tableName, col) {
        if (!col.references) return '';
        return `ALTER TABLE ${this.escapeName(tableName)} ADD CONSTRAINT \`fk_${tableName}_${col.name}\` FOREIGN KEY (${this.escapeName(col.name)}) REFERENCES ${this.escapeName(col.references.table)}(${this.escapeName(col.references.column)})`;
    },

    mapType(type) {
        const typeMap = {
            'INT': 'INT',
            'INTEGER': 'INT',
            'BIGINT': 'BIGINT',
            'SMALLINT': 'SMALLINT',
            'TINYINT': 'TINYINT',
            'MEDIUMINT': 'MEDIUMINT',
            'FLOAT': 'FLOAT',
            'DOUBLE': 'DOUBLE',
            'DECIMAL': 'DECIMAL(10,2)',
            'NUMERIC': 'NUMERIC(10,2)',
            'VARCHAR': 'VARCHAR(255)',
            'CHAR': 'CHAR(1)',
            'TEXT': 'TEXT',
            'LONGTEXT': 'LONGTEXT',
            'MEDIUMTEXT': 'MEDIUMTEXT',
            'TINYTEXT': 'TINYTEXT',
            'DATE': 'DATE',
            'TIME': 'TIME',
            'DATETIME': 'DATETIME',
            'TIMESTAMP': 'TIMESTAMP',
            'YEAR': 'YEAR(4)',
            'BOOLEAN': 'BOOLEAN',
            'BOOL': 'TINYINT(1)',
            'BLOB': 'BLOB',
            'TINYBLOB': 'TINYBLOB',
            'MEDIUMBLOB': 'MEDIUMBLOB',
            'LONGBLOB': 'LONGBLOB',
            'JSON': 'JSON',
            'ENUM': 'ENUM(\'value1\',\'value2\')',
            'SET': 'SET(\'value1\',\'value2\')',
            'BINARY': 'BINARY(255)',
            'VARBINARY': 'VARBINARY(255)',
            'BIT': 'BIT(8)',
            'SERIAL': 'SERIAL'
        };

        const upperType = type.toUpperCase().replace(/\([^)]*\)/g, '');
        
        if (typeMap[upperType]) {
            const lengthMatch = type.match(/\((\d+)(?:,(\d+))?\)/);
            if (lengthMatch) {
                if (upperType === 'VARCHAR' || upperType === 'CHAR' || upperType === 'BINARY' || upperType === 'VARBINARY') {
                    return `${typeMap[upperType].replace('255', lengthMatch[1])}`;
                }
                if (upperType === 'DECIMAL' || upperType === 'NUMERIC') {
                    return `DECIMAL(${lengthMatch[1]}${lengthMatch[2] ? ',' + lengthMatch[2] : ''})`;
                }
                if (upperType === 'BIT') {
                    return `BIT(${lengthMatch[1]})`;
                }
            }
            return typeMap[upperType];
        }

        return type;
    },

    escapeName(name) {
        if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
            return name;
        }
        return `\`${name}\``;
    },

    generateMermaid(tables) {
        let mermaid = 'erDiagram\n';
        
        for (const table of tables) {
            mermaid += `    ${this.toCamelCase(table.name)} {\n`;
            
            for (const col of table.columns) {
                let type = col.type.toLowerCase();
                if (col.isPrimaryKey) {
                    mermaid += `        ${type} ${col.name} PK\n`;
                } else if (col.isForeignKey) {
                    mermaid += `        ${type} ${col.name} FK\n`;
                } else {
                    mermaid += `        ${type} ${col.name}\n`;
                }
            }
            
            mermaid += '    }\n';
        }

        for (const table of tables) {
            for (const col of table.columns) {
                if (col.isForeignKey && col.references) {
                    mermaid += `    ${this.toCamelCase(table.name)} ||--o{ ${this.toCamelCase(col.references.table)} : "${col.name}"\n`;
                }
            }
        }

        return mermaid;
    },

    toCamelCase(str) {
        return str.charAt(0).toUpperCase() + str.slice(1).replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = SQLGenerator;
}
