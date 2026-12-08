import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RevenueByPoleItem, RevenueBySectorItem } from '@/types/dashboard.types';
import { POLE_LABELS, SECTOR_LABELS } from '@/types/enums.types';
import { formatCompactEur } from '@/utils/currency.util';

interface RevenueByPoleChartProps {
  byPole: RevenueByPoleItem[];
  bySector: RevenueBySectorItem[];
}

const SLDS_PALETTE = ['#0176D3', '#1B96FF', '#2E844A', '#FE9339'] as const;

export function RevenueByPoleChart({ byPole, bySector }: RevenueByPoleChartProps) {
  const poleData = byPole.map((item) => ({
    name: POLE_LABELS[item.pole],
    shortName:
      item.pole === 'MARKETING_DIGITAL'
        ? 'Marketing'
        : item.pole === 'DEV_WEB_UX'
          ? 'Dev & UX'
          : 'Maintenance',
    amount: Number(item.amountHT),
    sharePct: item.sharePct,
    missions: item.missionsCount,
  }));

  const sectorData = bySector.map((item) => ({
    name: SECTOR_LABELS[item.sector],
    amount: Number(item.amountHT),
    sharePct: item.sharePct,
    missions: item.missionsCount,
  }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Barres CA par Pôle avec légende alignée à droite */}
      <Card className="flex flex-col">
        <CardHeader className="min-h-[76px] pb-2">
          <CardTitle className="truncate">Répartition CA par Pôle d'activité</CardTitle>
          <CardDescription className="truncate">
            Ventilation annuelle HT (45% Marketing • 40% Dev/UX • 15% TMA)
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-center">
          <div className="h-56 w-full sm:flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={poleData} margin={{ top: 10, right: 8, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEC" vertical={false} />
                <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#5C5C5C' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(val: number) => formatCompactEur(val)}
                  tick={{ fontSize: 11, fill: '#5C5C5C' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(val: number) => `${val.toLocaleString('fr-FR')} € HT`} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={44}>
                  {poleData.map((_, idx) => (
                    <Cell key={idx} fill={SLDS_PALETTE[idx % SLDS_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex shrink-0 flex-col gap-3 sm:w-52 sm:border-l sm:border-[#E5E5E5] sm:pl-5">
            {poleData.map((entry, idx) => (
              <div key={entry.name} className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: SLDS_PALETTE[idx % SLDS_PALETTE.length] }}
                  />
                  <span className="truncate text-xs font-medium text-[#181818]">{entry.name}</span>
                </div>
                <p className="pl-4 text-xs text-[#5C5C5C]">
                  <span className="font-bold text-[#181818]">{entry.sharePct}%</span> •{' '}
                  {formatCompactEur(entry.amount)} ({entry.missions} missions)
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Donut CA par Secteur avec légende alignée à droite façon Wave Analytics */}
      <Card className="flex flex-col">
        <CardHeader className="min-h-[76px] pb-2">
          <CardTitle className="truncate">Répartition CA par Secteur client</CardTitle>
          <CardDescription className="truncate">
            Portefeuille B2B actif — 4 secteurs clés (40% / 30% / 20% / 10%)
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-center">
          <div className="h-56 w-full sm:w-52 sm:shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sectorData}
                  dataKey="amount"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {sectorData.map((_, idx) => (
                    <Cell key={idx} fill={SLDS_PALETTE[idx % SLDS_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => `${val.toLocaleString('fr-FR')} € HT`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-1 flex-col gap-3 sm:border-l sm:border-[#E5E5E5] sm:pl-5">
            {sectorData.map((entry, idx) => (
              <div key={entry.name} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: SLDS_PALETTE[idx % SLDS_PALETTE.length] }}
                  />
                  <span className="truncate text-xs font-medium text-[#181818]">{entry.name}</span>
                </div>
                <div className="shrink-0 text-right text-xs">
                  <span className="font-bold text-[#181818]">{entry.sharePct}%</span>
                  <span className="ml-1.5 text-[#5C5C5C]">({formatCompactEur(entry.amount)})</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
