const SQLParser = {
    parse(sql) {
        const tables = [];
        const cleanSql = this.removeComments(sql);
        
        const createTableMatches = cleanSql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?\s*\(([\s\S]*?)\)(?:ENGINE=|;|$)/gi);
        
        if (!createTableMatches) {
            return { tables: [], error: 'No se encontraron instrucciones CREATE TABLE' };
        }

        for (const match of createTableMatches) {
            const table = this.parseCreateTable(match);
            if (table) {
                tables.push(table);
            }
        }

        this.linkForeignKeys(tables);
        
        return { tables, error: null };
    },

    removeComments(sql) {
        return sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    },

    parseCreateTable(createSql) {
        const tableNameMatch = createSql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?/i);
        if (!tableNameMatch) return null;

        const tableName = tableNameMatch[1];
        const bodyMatch = createSql.match(/\(([\s\S]*)\)(?:ENGINE=|;|$)/i);
        if (!bodyMatch) return null;

        const columns = [];
        const foreignKeys = [];
        const primaryKeys = [];
        const uniqueKeys = [];
        
        const lines = this.splitAndClean(bodyMatch[1]);

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;

            if (trimmed.toUpperCase().startsWith('PRIMARY KEY')) {
                const pkMatch = trimmed.match(/PRIMARY KEY\s*\(([^)]+)\)/i);
                if (pkMatch) {
                    const pkCols = pkMatch[1].split(',').map(c => c.trim().replace(/[`"]/g, ''));
                    primaryKeys.push(...pkCols);
                }
                continue;
            }

            if (trimmed.toUpperCase().startsWith('FOREIGN KEY')) {
                const fkMatch = trimmed.match(/FOREIGN KEY\s*\(([^)]+)\)\s*REFERENCES\s+[`"]?(\w+)[`"]?\s*\(([^)]+)\)/i);
                if (fkMatch) {
                    foreignKeys.push({
                        column: fkMatch[1].replace(/[`"]/g, ''),
                        refTable: fkMatch[2],
                        refColumn: fkMatch[3].replace(/[`"]/g, '')
                    });
                }
                continue;
            }

            if (trimmed.toUpperCase().startsWith('UNIQUE') || trimmed.toUpperCase().startsWith('KEY') && trimmed.toUpperCase().includes('UNIQUE')) {
                const uniqueMatch = trimmed.match(/(?:UNIQUE\s+)?KEY\s+[`"]?(\w+)[`"]?\s*\(([^)]+)\)/i);
                if (uniqueMatch) {
                    const uniqueCols = uniqueMatch[2].split(',').map(c => c.trim().replace(/[`"]/g, ''));
                    uniqueKeys.push(...uniqueCols);
                }
                continue;
            }

            if (trimmed.toUpperCase().startsWith('KEY') || 
                trimmed.toUpperCase().startsWith('INDEX') ||
                trimmed.toUpperCase().startsWith('CONSTRAINT')) {
                continue;
            }

            const column = this.parseColumn(trimmed);
            if (column) {
                columns.push(column);
            }
        }

        for (const pk of primaryKeys) {
            const col = columns.find(c => c.name === pk);
            if (col) {
                col.isPrimaryKey = true;
            }
        }

        for (const uk of uniqueKeys) {
            const col = columns.find(c => c.name === uk);
            if (col) {
                col.isUnique = true;
            }
        }

        for (const fk of foreignKeys) {
            const col = columns.find(c => c.name === fk.column);
            if (col) {
                col.isForeignKey = true;
                col.references = {
                    table: fk.refTable,
                    column: fk.refColumn
                };
            }
        }

        return {
            name: tableName,
            columns: columns,
            foreignKeys: foreignKeys,
            primaryKeys: primaryKeys
        };
    },

    splitAndClean(body) {
        let result = [];
        let current = '';
        let parenCount = 0;

        for (const char of body) {
            if (char === '(') parenCount++;
            if (char === ')') parenCount--;
            
            if (char === ',' && parenCount === 0) {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        
        if (current.trim()) {
            result.push(current);
        }

        return result;
    },

    parseColumn(line) {
        const parts = line.split(/\s+/);
        if (parts.length < 2) return null;

        let name = parts[0].replace(/[`"]/g, '');
        let type = parts[1].toUpperCase();
        
        const column = {
            name: name,
            type: type,
            length: null,
            isPrimaryKey: false,
            isForeignKey: false,
            isUnique: false,
            isNullable: true,
            autoIncrement: false,
            defaultValue: null,
            references: null,
            comment: null,
            collate: null,
            check: null
        };

        const fullLine = line;
        const upperLine = fullLine.toUpperCase();
        
        const lengthMatch = fullLine.match(/\((\d+)(?:,(\d+))?\)/);
        if (lengthMatch) {
            column.length = lengthMatch[2] ? `${lengthMatch[1]},${lengthMatch[2]}` : lengthMatch[1];
            column.type = type + (lengthMatch[2] ? `(${lengthMatch[1]},${lengthMatch[2]})` : `(${lengthMatch[1]})`);
        }
        
        if (upperLine.includes('PRIMARY KEY')) {
            column.isPrimaryKey = true;
        }
        
        if (upperLine.includes('FOREIGN KEY') || upperLine.includes('REFERENCES')) {
            column.isForeignKey = true;
        }
        
        if (upperLine.includes('UNIQUE')) {
            column.isUnique = true;
        }
        
        if (upperLine.includes('NOT NULL')) {
            column.isNullable = false;
        } else if (upperLine.includes('NULL')) {
            column.isNullable = true;
        }
        
        if (upperLine.includes('AUTO_INCREMENT') || upperLine.includes('AUTOINCREMENT')) {
            column.autoIncrement = true;
        }

        const defaultMatch = fullLine.match(/DEFAULT\s+([^\s,]+)/i);
        if (defaultMatch) {
            column.defaultValue = defaultMatch[1];
        }

        const refMatch = fullLine.match(/REFERENCES\s+[`"]?(\w+)[`"]?\s*\([`"]?(\w+)[`"]?\)/i);
        if (refMatch) {
            column.isForeignKey = true;
            column.references = {
                table: refMatch[1],
                column: refMatch[2]
            };
        }

        const commentMatch = fullLine.match(/COMMENT\s+['"]([^'"]+)['"]/i);
        if (commentMatch) {
            column.comment = commentMatch[1];
        }

        const collateMatch = fullLine.match(/COLLATE\s+[`"]?(\w+)[`"]?/i);
        if (collateMatch) {
            column.collate = collateMatch[1];
        }

        return column;
    },

    linkForeignKeys(tables) {
        const tableNames = tables.map(t => t.name);
        
        for (const table of tables) {
            for (const col of table.columns) {
                if (col.isForeignKey && col.references) {
                    if (!tableNames.includes(col.references.table)) {
                        col.isForeignKey = false;
                        col.references = null;
                    }
                }
            }
        }
    },

    getRelationships(tables) {
        const relationships = [];
        
        for (const table of tables) {
            for (const col of table.columns) {
                if (col.isForeignKey && col.references) {
                    const targetTable = tables.find(t => t.name === col.references.table);
                    if (targetTable) {
                        relationships.push({
                            fromTable: table.name,
                            fromColumn: col.name,
                            toTable: col.references.table,
                            toColumn: col.references.column,
                            type: '1:n'
                        });
                    }
                }
            }
        }
        
        return relationships;
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = SQLParser;
}
