'use client';

import React, { useSyncExternalStore } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupiah } from '@/lib/utils';

export interface SalesChartDatum {
  label: string;
  pendapatan: number;
  transaksi: number;
}

interface SalesChartProps {
  data: SalesChartDatum[];
}

const emptySubscribe = () => () => {};

export function SalesChart({ data }: SalesChartProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div className="flex h-72 w-full items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
        Memuat grafik penjualan...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-72 w-full items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
        Belum ada data penjualan pada periode ini.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 14, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="smartmartEmerald" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            width={76}
            tickFormatter={(val: number) =>
              val >= 1000000
                ? `Rp${(val / 1000000).toFixed(1)}jt`
                : val >= 1000
                  ? `Rp${Math.round(val / 1000)}rb`
                  : `Rp${val}`
            }
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.08)',
              fontSize: '12px',
            }}
            formatter={(value, name) => {
              if (name === 'pendapatan') {
                return [formatRupiah(Number(value ?? 0)), 'Pendapatan'];
              }
              return [String(value ?? 0), 'Transaksi'];
            }}
          />
          <Area
            type="monotone"
            dataKey="pendapatan"
            stroke="#16a34a"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#smartmartEmerald)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
