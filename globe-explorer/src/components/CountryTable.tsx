import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {useVirtualizer} from '@tanstack/react-virtual';
import {Select} from '@base-ui/react/select';
import {useCountries} from '../hooks/useCountries.ts';
import {useCountryState} from '../hooks/useCountryState.ts';
import {useGlobeContext} from '../hooks/useGlobeContext.ts';
import {useTheme} from '../hooks/useTheme.ts';
import {cn} from '../lib/cn.ts';
import {
  inputClass,
  listItemClass,
  mutedClass,
  panelClass,
} from '../lib/panelStyles.ts';
import type {ColumnDef, SortingState} from '@tanstack/react-table';
import type {Country} from '../types/country.ts';

const columnHelper = createColumnHelper<Country>();

function formatPopulation(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatArea(n: number | undefined): string {
  return n === undefined ? '\u2014' : n.toLocaleString('en-US');
}

const columns: Array<ColumnDef<Country, unknown>> = [
  columnHelper.display({
    id: 'flag',
    header: '',
    size: 36,
    cell: ({row}) => (
      <img
        src={row.original.flags.svg}
        alt=""
        className="h-4 w-6 rounded-sm object-cover"
      />
    ),
  }) as ColumnDef<Country, unknown>,
  columnHelper.accessor((row) => row.name.common, {
    id: 'name',
    header: 'Name',
    size: 140,
    sortingFn: 'alphanumeric',
  }) as ColumnDef<Country, unknown>,
  columnHelper.accessor((row) => row.capital?.join(', ') ?? '—', {
    id: 'capital',
    header: 'Capital',
    size: 120,
    enableSorting: false,
  }) as ColumnDef<Country, unknown>,
  columnHelper.accessor('population', {
    header: 'Pop.',
    size: 80,
    cell: ({getValue}) => formatPopulation(getValue()),
  }) as ColumnDef<Country, unknown>,
  columnHelper.accessor('area', {
    header: 'Area',
    size: 90,
    cell: ({getValue}) => formatArea(getValue()),
  }) as ColumnDef<Country, unknown>,
  columnHelper.accessor('region', {
    header: 'Region',
    size: 100,
  }) as ColumnDef<Country, unknown>,
];

const REGIONS = [
  'Africa',
  'Americas',
  'Antarctic',
  'Asia',
  'Europe',
  'Oceania',
];

const TABLE_HORIZONTAL_PADDING = 24;

export function CountryTable() {
  const {data: countries} = useCountries();
  const {selectedCode, hoveredCode} = useCountryState();
  const globe = useGlobeContext();
  const {theme} = useTheme();
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const internalSelectRef = useRef(false);
  const [sorting, setSorting] = useState<SortingState>([
    {id: 'name', desc: false},
  ]);
  const parentRef = useRef<HTMLDivElement>(null);

  const data = useMemo(() => countries ?? [], [countries]);

  const filteredData = useMemo(() => {
    let result = data;
    if (regionFilter) {
      result = result.filter((c) => c.region === regionFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((c) => c.name.common.toLowerCase().includes(q));
    }
    return result;
  }, [data, regionFilter, search]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {sorting},
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const {rows} = table.getRowModel();
  const tableWidth = table.getTotalSize() + TABLE_HORIZONTAL_PADDING;

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 10,
  });

  // Clear filters only on external select (globe click), not on internal table click
  useEffect(() => {
    if (!selectedCode) return;
    if (internalSelectRef.current) {
      internalSelectRef.current = false;
      return;
    }
    setSearch('');
    setRegionFilter('');
  }, [selectedCode]);

  // Scroll to selected row
  useEffect(() => {
    if (!selectedCode) return;
    const idx = rows.findIndex((r) => r.original.cca3 === selectedCode);
    if (idx >= 0) {
      virtualizer.scrollToIndex(idx, {align: 'center'});
    }
  }, [selectedCode, rows, virtualizer]);

  const handleSelect = useCallback(
    (code: string) => {
      if (!globe) return;
      internalSelectRef.current = true;
      globe.ctx.modules.countryState.select(code);
    },
    [globe],
  );

  const handleHover = useCallback(
    (code: string | null) => {
      if (!globe) return;
      globe.ctx.modules.countryState.hover(code);
    },
    [globe],
  );

  return (
    <div
      className={cn(
        'pointer-events-auto absolute top-4 left-4 z-10 flex w-[36rem] flex-col rounded-xl border shadow-xl',
        panelClass(theme),
        'max-lg:w-64',
        'max-md:inset-x-0 max-md:top-auto max-md:left-0 max-md:mx-2 max-md:w-auto max-md:rounded-xl',
        selectedCode
          ? 'max-h-[calc(100dvh-2rem)] max-md:hidden'
          : 'max-h-[calc(100dvh-2rem)] max-md:bottom-[calc(1rem+env(safe-area-inset-bottom))] max-md:max-h-60',
        'max-md:transition-all max-md:duration-300',
      )}
    >
      {/* Filters */}
      <div
        className={cn(
          'flex flex-wrap items-center gap-2 border-b px-3 py-2',
          theme === 'dark' ? 'border-white/10' : 'border-slate-200',
        )}
      >
        <div className="relative flex-1">
          <input
            ref={searchRef}
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              'w-full rounded-lg px-2 py-1 pr-7 text-sm outline-none focus:ring-1',
              inputClass(theme),
            )}
          />
          {search && (
            <button
              type="button"
              className={cn(
                'absolute top-1/2 right-1.5 -translate-y-1/2',
                mutedClass(theme),
              )}
              onClick={() => {
                setSearch('');
                searchRef.current?.focus();
              }}
            >
              <svg
                viewBox="0 0 16 16"
                fill="currentColor"
                className="h-3.5 w-3.5"
              >
                <path d="M4.28 3.22a.75.75 0 0 0-1.06 1.06L6.94 8l-3.72 3.72a.75.75 0 1 0 1.06 1.06L8 9.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L9.06 8l3.72-3.72a.75.75 0 0 0-1.06-1.06L8 6.94 4.28 3.22Z" />
              </svg>
            </button>
          )}
        </div>
        <Select.Root
          value={regionFilter || null}
          onValueChange={(value) => setRegionFilter(value ?? '')}
        >
          <Select.Trigger
            className={cn(
              'flex items-center gap-1 rounded-lg py-1 pl-3 pr-2 text-sm outline-none focus:ring-1',
              inputClass(theme),
            )}
          >
            <Select.Value placeholder="All regions" />
            <Select.Icon className={mutedClass(theme)}>
              <svg viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
                <path d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z" />
              </svg>
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner side="bottom" align="end" sideOffset={4}>
              <Select.Popup
                className={cn(
                  'z-50 rounded-lg border py-1 shadow-xl',
                  panelClass(theme),
                )}
              >
                <Select.Item
                  value={null}
                  className={cn(
                    'flex cursor-pointer items-center px-3 py-1.5 text-sm outline-none',
                    theme === 'dark'
                      ? 'data-highlighted:bg-slate-600/40 data-highlighted:text-white text-slate-300'
                      : 'data-highlighted:bg-slate-200 data-highlighted:text-slate-900 text-slate-700',
                  )}
                >
                  <Select.ItemText>All regions</Select.ItemText>
                </Select.Item>
                {REGIONS.map((r) => (
                  <Select.Item
                    key={r}
                    value={r}
                    className={cn(
                      'flex cursor-pointer items-center px-3 py-1.5 text-sm outline-none',
                      'data-highlighted:bg-slate-600/40 data-highlighted:text-white',
                      theme === 'dark' ? 'text-slate-300' : 'text-slate-800',
                    )}
                  >
                    <Select.ItemText>{r}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className="panel-scroll overflow-x-auto overscroll-contain rounded-b-[inherit]">
        <div style={{minWidth: tableWidth}}>
          {/* Header */}
          <div
            className={cn(
              'flex border-b px-3 py-1 text-xs',
              theme === 'dark'
                ? 'border-white/5 text-slate-400'
                : 'border-slate-200 text-slate-500',
            )}
          >
            {table.getHeaderGroups().map((hg) =>
              hg.headers.map((header) => (
                <div
                  key={header.id}
                  className={cn(
                    'shrink-0 select-none',
                    header.column.getCanSort() &&
                      (theme === 'dark'
                        ? 'cursor-pointer hover:text-white'
                        : 'cursor-pointer hover:text-slate-800'),
                  )}
                  style={{width: header.getSize()}}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  )}
                  {header.column.getIsSorted() === 'asc' && ' \u2191'}
                  {header.column.getIsSorted() === 'desc' && ' \u2193'}
                </div>
              )),
            )}
          </div>

          {/* Virtualized rows */}
          <div ref={parentRef} className="panel-scroll overflow-y-auto">
            <div
              style={{
                height: virtualizer.getTotalSize(),
                position: 'relative',
              }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const row = rows[virtualRow.index];
                return (
                  <TableRow
                    key={row.original.cca3}
                    row={row}
                    isSelected={row.original.cca3 === selectedCode}
                    isHovered={row.original.cca3 === hoveredCode}
                    theme={theme}
                    onSelect={handleSelect}
                    onHover={handleHover}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: virtualRow.size,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  />
                );
              })}
            </div>
            {rows.length === 0 && (
              <p
                className={cn(
                  'px-3 py-4 text-center text-sm',
                  mutedClass(theme),
                )}
              >
                No countries found
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TableRowProps {
  row: ReturnType<
    ReturnType<typeof useReactTable<Country>>['getRowModel']
  >['rows'][number];
  isSelected: boolean;
  isHovered: boolean;
  theme: 'dark' | 'light';
  onSelect: (code: string) => void;
  onHover: (code: string | null) => void;
  style: React.CSSProperties;
}

const TableRow = memo(
  forwardRef<HTMLDivElement, TableRowProps>(function TableRow(
    {row, isSelected, isHovered, theme, onSelect, onHover, style},
    ref,
  ) {
    return (
      <div
        ref={ref}
        role="button"
        tabIndex={0}
        className={cn(
          'flex cursor-pointer items-center px-3 text-sm transition-colors',
          listItemClass(theme, isSelected, isHovered),
        )}
        style={style}
        onClick={() => onSelect(row.original.cca3)}
        onPointerEnter={() => onHover(row.original.cca3)}
        onPointerLeave={() => onHover(null)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSelect(row.original.cca3);
        }}
      >
        {row.getVisibleCells().map((cell) => (
          <div
            key={cell.id}
            className="shrink-0 truncate"
            style={{width: cell.column.getSize()}}
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </div>
        ))}
      </div>
    );
  }),
);
