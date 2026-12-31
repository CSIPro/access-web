import { FC, ReactNode } from "react";

interface Props {
  /** The first column names each row. */
  columns: string[];
  rows: { key: string; cells: ReactNode[] }[];
}

/** The numbers of a chart, closed until someone asks for them. */
export const DataTable: FC<Props> = ({ columns, rows }) => (
  <details className="text-sm">
    <summary className="w-fit cursor-pointer rounded-sm py-1 text-neutral-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
      Ver como tabla
    </summary>
    <div className="mt-2 max-h-80 overflow-auto">
      <table className="w-full tabular-nums">
        <thead className="sticky top-0 bg-panel text-neutral-300">
          <tr>
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={
                  index === 0
                    ? "py-2 text-left font-medium"
                    : "py-2 pl-3 text-right font-medium"
                }
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells: [name, ...values] }) => (
            <tr key={key} className="border-t border-neutral-800">
              <th scope="row" className="h-10 text-left font-normal">
                {name}
              </th>
              {values.map((value, index) => (
                <td key={columns[index + 1]} className="pl-3 text-right">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </details>
);
