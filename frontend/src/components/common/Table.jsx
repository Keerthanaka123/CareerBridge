import React from 'react';

const Table = ({ columns = [], data = [], emptyMessage = 'No records found.' }) => {
  if (!data.length) {
    return (
      <div className="text-center py-10 text-sm text-charcoal-500 bg-ivory-50 rounded-xl border border-ivory-200">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-ivory-200 bg-white">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-ivory-100 border-b border-ivory-200">
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-navy-900"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ivory-200/70 text-sm">
          {data.map((row, idx) => (
            <tr key={row._id || row.id || idx} className="hover:bg-ivory-50/70 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3.5 text-charcoal-800 align-middle">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
