export default function DataTable({ columns, rows, empty = 'No records found.', keyField = 'id' }) {
  if (!rows?.length) {
    return (
      <div className="surface-card border-dashed px-4 sm:px-6 py-12 sm:py-14 text-center text-[#525252] text-sm">
        {empty}
      </div>
    )
  }

  const primaryCol = columns.find((c) => c.key !== 'sno' && c.key !== 'actions') || columns[0]
  const actionCol = columns.find((c) => c.key === 'actions')
  const detailCols = columns.filter((c) => c !== primaryCol && c !== actionCol && c.key !== 'sno')

  return (
    <>
      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {rows.map((row, idx) => (
          <article key={row[keyField] ?? idx} className="surface-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#525252]">
                  #{idx + 1}
                </p>
                <div className="mt-1 font-semibold text-[#4a90b0] break-words">
                  {primaryCol.render ? primaryCol.render(row, idx) : row[primaryCol.key]}
                </div>
              </div>
              {actionCol && (
                <div className="shrink-0">
                  {actionCol.render ? actionCol.render(row, idx) : row[actionCol.key]}
                </div>
              )}
            </div>
            <dl className="mt-3 space-y-2">
              {detailCols.map((col) => (
                <div key={col.key} className="flex justify-between gap-3 text-sm border-t border-[#f4c9d4] pt-2">
                  <dt className="text-[#525252] shrink-0">{col.label}</dt>
                  <dd className="text-right text-[#4a90b0] break-words min-w-0">
                    {col.render ? col.render(row, idx) : row[col.key]}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>

      {/* Desktop table */}
      <div className="surface-card overflow-hidden hidden md:block">
        <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-[#eef7fc] text-left">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#525252] whitespace-nowrap"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={row[keyField] ?? idx}
                  className="border-t border-[#f4c9d4] transition-colors hover:bg-[#F8F4EE]"
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 align-middle whitespace-nowrap text-[#4a90b0]">
                      {col.render ? col.render(row, idx) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
