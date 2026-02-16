import { useState, useMemo } from 'react';
import { Database, Upload, Search } from 'lucide-react';

interface Column {
  name: string;
  type: string;
  isKey: boolean;
}

interface Relationship {
  from: string;
  to: string;
  keys: string[];
}

interface RawData {
  sortedTableNames: string[];
  tableData: Record<string, { columns: Column[] }>;
  allRelationships: Relationship[];
}

const SegmentERD = () => {
  const [processing, setProcessing] = useState(false);
  const [rawData, setRawData] = useState<RawData | null>(null);
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());
  const [tableCount, setTableCount] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setProcessing(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const content = event.target.result;
        processData(content);
      } catch (err) {
        alert('Error processing file: ' + err.message);
        setProcessing(false);
      }
    };

    reader.readAsText(file);
  };

  const processData = (content) => {
    const lines = content.split('\n');
    const tableData = {};

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const parts = line.split(',');
      if (parts.length < 4) continue;

      const tableName = parts[1]?.replace(/"/g, '').trim();
      const columnName = parts[2]?.replace(/"/g, '').trim();
      const dataType = parts[3]?.replace(/"/g, '').trim();

      if (!tableName || !columnName) continue;
      if (tableName.endsWith('_view')) continue;

      if (!tableData[tableName]) {
        tableData[tableName] = { columns: [] };
      }

      const lc = columnName.toLowerCase();
      const isKey = /(?:^|_)id(?:$|_)/.test(lc) ||
                    /(?:^|_)key(?:$|_)/.test(lc) ||
                    lc === 'email';

      tableData[tableName].columns.push({
        name: columnName,
        type: dataType,
        isKey
      });
    }

    const relationships = [];
    const tableNames = Object.keys(tableData);

    for (let i = 0; i < tableNames.length; i++) {
      for (let j = i + 1; j < tableNames.length; j++) {
        const table1 = tableNames[i];
        const table2 = tableNames[j];

        const keys1 = tableData[table1].columns.filter(c => c.isKey).map(c => c.name);
        const keys2 = tableData[table2].columns.filter(c => c.isKey).map(c => c.name);

        const commonKeys = keys1.filter(k => keys2.includes(k));

        if (commonKeys.length > 0) {
          relationships.push({ from: table1, to: table2, keys: commonKeys });
        }
      }
    }

    const connectionCount = {};
    tableNames.forEach(t => connectionCount[t] = 0);
    relationships.forEach(r => {
      connectionCount[r.from]++;
      connectionCount[r.to]++;
    });

    const sortedTableNames = tableNames
      .sort((a, b) => connectionCount[b] - connectionCount[a]);

    setRawData({ sortedTableNames, tableData, allRelationships: relationships });
    setProcessing(false);
  };

  // Compute layout dynamically based on tableCount + expandedTables
  const displayData = useMemo(() => {
    if (!rawData) return null;

    const query = searchQuery.toLowerCase();
    const topTables = rawData.sortedTableNames
      .filter(name => !query || name.toLowerCase().includes(query))
      .slice(0, tableCount);
    const filteredRelationships = rawData.allRelationships.filter(r =>
      topTables.includes(r.from) && topTables.includes(r.to)
    );

    const cols = 4;
    const tableWidth = 250;
    const tableSpacing = 100;
    const headerHeight = 40;
    const colRowHeight = 24;
    const rowGap = 40;

    const getTableHeight = (tableName) => {
      const columns = rawData.tableData[tableName].columns;
      const isExpanded = expandedTables.has(tableName);
      const displayCount = isExpanded ? columns.length : Math.min(columns.length, 8);
      const hasMoreFooter = !isExpanded && columns.length > 8;
      return headerHeight + displayCount * colRowHeight + (hasMoreFooter ? 30 : 0);
    };

    const rowCount = Math.ceil(topTables.length / cols);
    const rowHeights = [];
    for (let row = 0; row < rowCount; row++) {
      let maxH = 0;
      for (let col = 0; col < cols; col++) {
        const idx = row * cols + col;
        if (idx < topTables.length) {
          maxH = Math.max(maxH, getTableHeight(topTables[idx]));
        }
      }
      rowHeights.push(maxH);
    }

    const rowY = [50];
    for (let row = 1; row < rowCount; row++) {
      rowY.push(rowY[row - 1] + rowHeights[row - 1] + rowGap);
    }

    const tables = topTables.map((name, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      return {
        name,
        x: 50 + col * (tableWidth + tableSpacing),
        y: rowY[row],
        allColumns: rawData.tableData[name].columns
      };
    });

    const width = 50 + cols * (tableWidth + tableSpacing);
    const lastRow = rowCount - 1;
    const height = (rowY[lastRow] || 50) + (rowHeights[lastRow] || 0) + 50;

    return { tables, relationships: filteredRelationships, width, height };
  }, [rawData, tableCount, expandedTables, searchQuery]);

  const toggleTable = (tableName) => {
    const newExpanded = new Set(expandedTables);
    if (newExpanded.has(tableName)) {
      newExpanded.delete(tableName);
    } else {
      newExpanded.add(tableName);
    }
    setExpandedTables(newExpanded);
  };

  const maxTables = rawData ? rawData.sortedTableNames.length : 0;

  if (!displayData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center max-w-md">
          <Database className="w-16 h-16 text-blue-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            {processing ? 'Generating ERD...' : 'Upload BigQuery Schema'}
          </h2>
          <p className="text-slate-600 mb-6">
            {processing ? 'Creating Entity Relationship Diagram...' : 'Upload your CSV to generate an ERD diagram'}
          </p>
          {!processing && (
            <label className="inline-block cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                <span>Choose CSV File</span>
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-full mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Database className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-slate-800">Entity Relationship Diagram</h1>
                <p className="text-sm text-slate-500">Top {displayData.tables.length} connected tables</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search tables..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-slate-700">Tables:</label>
                <input
                  type="range"
                  min={1}
                  max={Math.min(maxTables, 200)}
                  value={tableCount}
                  onChange={(e) => setTableCount(Number(e.target.value))}
                  className="w-40 accent-blue-600"
                />
                <span className="text-sm font-bold text-blue-600 w-8 text-center">{tableCount}</span>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{displayData.tables.length}</div>
                <div className="text-sm text-slate-600">Tables</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{displayData.relationships.length}</div>
                <div className="text-sm text-slate-600">Relationships</div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 overflow-auto">
          <svg width={displayData.width} height={displayData.height}>
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="10"
                refX="9"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 10 3, 0 6" fill="#64748b" />
              </marker>
            </defs>

            {/* Draw relationship lines */}
            {displayData.relationships.map((rel, i) => {
              const fromTable = displayData.tables.find(t => t.name === rel.from);
              const toTable = displayData.tables.find(t => t.name === rel.to);
              if (!fromTable || !toTable) return null;

              const x1 = fromTable.x + 125;
              const y1 = fromTable.y + 20;
              const x2 = toTable.x + 125;
              const y2 = toTable.y + 20;

              return (
                <g key={i}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#94a3b8"
                    strokeWidth="2"
                    markerEnd="url(#arrowhead)"
                  />
                  <text
                    x={(x1 + x2) / 2}
                    y={(y1 + y2) / 2 - 5}
                    fill="#64748b"
                    fontSize="10"
                    textAnchor="middle"
                    className="select-none"
                  >
                    {rel.keys[0]}
                  </text>
                </g>
              );
            })}

            {/* Draw tables */}
            {displayData.tables.map((table, i) => {
              const isExpanded = expandedTables.has(table.name);
              const displayColumns = isExpanded ? table.allColumns : table.allColumns.slice(0, 8);
              const rowHeight = 24;
              const headerHeight = 40;
              const hasMore = !isExpanded && table.allColumns.length > 8;
              const tableHeight = headerHeight + displayColumns.length * rowHeight + (hasMore ? 30 : 0);

              return (
                <g key={i}>
                  {/* Table border */}
                  <rect
                    x={table.x}
                    y={table.y}
                    width="250"
                    height={tableHeight}
                    fill="white"
                    stroke="#cbd5e1"
                    strokeWidth="2"
                    rx="4"
                  />

                  {/* Table header - clickable */}
                  <rect
                    x={table.x}
                    y={table.y}
                    width="250"
                    height={headerHeight}
                    fill="#3b82f6"
                    rx="4"
                    className="cursor-pointer"
                    onClick={() => toggleTable(table.name)}
                  />
                  <rect
                    x={table.x}
                    y={table.y + headerHeight - 4}
                    width="250"
                    height="4"
                    fill="#3b82f6"
                  />

                  {/* Table name */}
                  <text
                    x={table.x + 125}
                    y={table.y + 20}
                    fill="white"
                    fontSize="13"
                    fontWeight="600"
                    textAnchor="middle"
                    className="select-none pointer-events-none"
                  >
                    {table.name.length > 28 ? table.name.substring(0, 28) + '...' : table.name}
                  </text>
                  <text
                    x={table.x + 125}
                    y={table.y + 34}
                    fill="white"
                    fontSize="10"
                    textAnchor="middle"
                    className="select-none pointer-events-none"
                  >
                    {table.allColumns.length} columns {'\u2022'} Click to {isExpanded ? 'collapse' : 'expand'}
                  </text>

                  {/* Columns */}
                  {displayColumns.map((col, j) => {
                    const y = table.y + headerHeight + j * rowHeight;

                    return (
                      <g key={j}>
                        {j % 2 === 1 && (
                          <rect
                            x={table.x}
                            y={y}
                            width="250"
                            height={rowHeight}
                            fill="#f8fafc"
                          />
                        )}

                        {col.isKey && (
                          <g transform={`translate(${table.x + 8}, ${y + 6})`}>
                            <rect width="12" height="12" fill="#fbbf24" rx="2" />
                            <text x="6" y="10" fill="white" fontSize="9" textAnchor="middle" fontWeight="bold">K</text>
                          </g>
                        )}

                        <text
                          x={table.x + (col.isKey ? 28 : 10)}
                          y={y + 16}
                          fill="#1e293b"
                          fontSize="11"
                          className="select-none"
                        >
                          {col.name.length > 22 ? col.name.substring(0, 22) + '...' : col.name}
                        </text>

                        <text
                          x={table.x + 240}
                          y={y + 16}
                          fill="#64748b"
                          fontSize="9"
                          textAnchor="end"
                          className="select-none"
                        >
                          {col.type}
                        </text>
                      </g>
                    );
                  })}

                  {hasMore && (
                    <g>
                      <rect
                        x={table.x}
                        y={table.y + headerHeight + displayColumns.length * rowHeight}
                        width="250"
                        height="30"
                        fill="#f1f5f9"
                        className="cursor-pointer"
                        onClick={() => toggleTable(table.name)}
                      />
                      <text
                        x={table.x + 125}
                        y={table.y + headerHeight + displayColumns.length * rowHeight + 19}
                        fill="#64748b"
                        fontSize="11"
                        textAnchor="middle"
                        fontStyle="italic"
                        className="select-none pointer-events-none"
                      >
                        ... +{table.allColumns.length - 8} more columns (click to expand)
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="mt-6 flex items-center gap-6 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-400 rounded"></div>
              <span>K = Key Column (ID, foreign key)</span>
            </div>
            <div className="flex items-center gap-2">
              <svg width="30" height="2">
                <line x1="0" y1="1" x2="30" y2="1" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrowhead)" />
              </svg>
              <span>Relationship (via shared key)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SegmentERD;
