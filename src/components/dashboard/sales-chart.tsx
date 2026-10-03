"use client";

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { useLanguage } from "@/hooks/use-language";
import { useAppData } from "@/hooks/use-app-data";
import type { Sale } from "@/lib/types";

interface SalesChartProps {
  data: Sale[];
}

export function SalesChart({ data }: SalesChartProps) {
  const { t } = useLanguage();
  const { companyInfo } = useAppData();

  const chartData = data.map((sale) => ({
    name: new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'}),
    total: sale.total,
  })).reverse();

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={chartData}>
        <XAxis
          dataKey="name"
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${companyInfo?.currency || 'Rs'} ${value}`}
        />
        <Tooltip 
            contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                borderColor: 'hsl(var(--border))'
            }}
        />
        <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
